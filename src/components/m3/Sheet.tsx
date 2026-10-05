import React, {useEffect, useRef} from 'react';
import {
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  View,
  ViewStyle,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {typeStyle, useTheme} from '../../theme/ThemeProvider';
import {withAlpha} from '../../theme/colorScheme';
import {AppText} from './AppText';
import {Button} from './Button';
import {PressableSurface, Surface} from './Surface';

const SCREEN = Dimensions.get('window');

export type SheetPosition = 'center' | 'bottom';

/**
 * Material 3 dialog (`center`) or bottom sheet (`bottom`).
 *
 * A single component because on Android they share the same scrim, the same
 * surface shape, the same type scale and the same dismissal rules; only the
 * position and the drag affordance differ.
 */
export function Sheet({
  visible,
  onDismiss,
  title,
  subtitle,
  children,
  footer,
  position = 'bottom',
  maxHeightRatio = position === 'center' ? 0.8 : 0.9,
  scrollable = false,
  contentStyle: _contentStyle,
  dismissible = true,
}: {
  visible: boolean;
  onDismiss: () => void;
  title?: string;
  subtitle?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  position?: SheetPosition;
  maxHeightRatio?: number;
  scrollable?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  dismissible?: boolean;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: visible ? 250 : 180,
      useNativeDriver: true,
    }).start();
  }, [visible, progress]);

  const translateY = position === 'bottom' ? 48 : 24;
  const animatedStyle = {
    opacity: progress,
    transform: [
      {
        translateY: progress.interpolate({
          inputRange: [0, 1],
          outputRange: [translateY, 0],
        }),
      },
    ],
  };

  const body = (
    <Animated.View
      style={[
        {
          backgroundColor:
            position === 'bottom'
              ? theme.colors.surfaceContainerLow
              : theme.colors.surfaceContainerHigh,
          borderRadius: theme.shape.extraLarge,
          maxHeight: SCREEN.height * maxHeightRatio,
          width: position === 'center' ? Math.min(SCREEN.width - 48, 400) : '100%',
          overflow: 'hidden',
          // Android draws no shadow for an elevated `Modal`, so the sheet needs
          // its own to lift off the scrim instead of reading as a flat wash.
          elevation: position === 'bottom' ? 12 : 8,
          shadowColor: '#000000',
          shadowOpacity: 0.28,
          shadowRadius: 16,
          shadowOffset: {width: 0, height: 4},
        },
        animatedStyle,
      ]}>
      <View style={{paddingHorizontal: 24, paddingTop: 20, paddingBottom: subtitle ? 8 : 12}}>
        {title ? (
          <AppText variant="headlineSmall" color={theme.colors.onSurface}>
            {title}
          </AppText>
        ) : null}
        {subtitle ? (
          <AppText
            variant="bodyMedium"
            color={theme.colors.onSurfaceVariant}
            style={{marginTop: 6}}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <View style={{flexShrink: 1}}>
        {scrollable ? (
          <ScrollView
            style={{maxHeight: SCREEN.height * maxHeightRatio * 0.55}}
            contentContainerStyle={{paddingBottom: 12}}
            keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        ) : (
          <View style={{paddingBottom: 8}}>{children}</View>
        )}
      </View>
      {footer ? (
        <View
          style={{
            paddingHorizontal: 20,
            paddingTop: 8,
            paddingBottom: position === 'bottom' ? Math.max(insets.bottom, 16) : 20,
            borderTopWidth: 1,
            borderTopColor: theme.colors.outlineVariant,
            flexDirection: 'row',
            justifyContent: 'flex-end',
            gap: 8,
            backgroundColor:
              position === 'bottom'
                ? theme.colors.surfaceContainerLow
                : theme.colors.surfaceContainerHigh,
          }}>
          {footer}
        </View>
      ) : position === 'bottom' ? (
        <View style={{height: Math.max(insets.bottom, 12)}} />
      ) : null}
    </Animated.View>
  );

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="none"
      onRequestClose={onDismiss}>
      <View
        style={{
          flex: 1,
          justifyContent: position === 'bottom' ? 'flex-end' : 'center',
          alignItems: 'center',
        }}>
        <Animated.View style={[StyleSheetAbsoluteFill, {opacity: progress}]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss"
            onPress={dismissible ? onDismiss : undefined}
            style={{
              flex: 1,
              backgroundColor: withAlpha(theme.colors.scrim, 0.42),
            }}
          />
        </Animated.View>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={
            position === 'bottom'
              ? {width: '100%', justifyContent: 'flex-end'}
              : undefined
          }
          pointerEvents="box-none">
          {position === 'bottom' ? (
            <BottomSheetDragHandle
              color={theme.colors.onSurfaceVariant}
              onDragToDismiss={dismissible ? onDismiss : undefined}
            />
          ) : null}
          {body}
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const StyleSheetAbsoluteFill = {
  position: 'absolute' as const,
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
};

function BottomSheetDragHandle({
  color,
  onDragToDismiss,
}: {
  color: string;
  onDragToDismiss?: () => void;
}) {
  const pan = useRef(new Animated.Value(0)).current;
  const onMove = useRef(false);

  const responder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 6,
      onPanResponderMove: (_, g) => {
        if (g.dy > 0) {
          onMove.current = true;
          pan.setValue(g.dy);
        }
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 90 || g.vy > 0.9) {
          Animated.timing(pan, {
            toValue: 400,
            duration: 180,
            useNativeDriver: true,
          }).start(() => onDragToDismiss?.());
          return;
        }
        Animated.spring(pan, {toValue: 0, useNativeDriver: true, bounciness: 0}).start();
      },
    }),
  ).current;

  return (
    <View
      {...responder.panHandlers}
      accessible={false}
      style={{alignItems: 'center', paddingTop: 12, paddingBottom: 4, height: 28, justifyContent: 'center'}}>
      <Animated.View
        style={{
          width: 32,
          height: 4,
          borderRadius: 2,
          backgroundColor: withAlpha(color, 0.32),
          transform: [{translateY: pan}],
        }}
      />
    </View>
  );
}

export function Dialog({
  visible,
  onDismiss,
  title,
  subtitle,
  children,
  confirmLabel = 'OK',
  cancelLabel = 'Cancel',
  onConfirm,
  confirmDestructive = false,
  dismissible = true,
}: {
  visible: boolean;
  onDismiss: () => void;
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  confirmDestructive?: boolean;
  dismissible?: boolean;
}) {
  return (
    <Sheet
      visible={visible}
      onDismiss={onDismiss}
      title={title}
      subtitle={subtitle}
      position="center"
      dismissible={dismissible}
      footer={
        <>
          <Button label={cancelLabel} variant="text" onPress={onDismiss} />
          <Button
            label={confirmLabel}
            variant={confirmDestructive ? 'danger' : 'filled'}
            onPress={onConfirm}
          />
        </>
      }>
      {children}
    </Sheet>
  );
}

/** Single-choice list used for the "Change Workout" and template pickers. */
export function RadioList<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{value: T; label: string; detail?: string; icon?: React.ReactNode}>;
  value: T | null;
  onChange: (value: T) => void;
}) {
  const theme = useTheme();
  return (
    <View style={{paddingHorizontal: 12, paddingVertical: 4}}>
      {options.map(option => {
        const selected = option.value === value;
        return (
          <PressableSurface
            key={option.value}
            onPress={() => onChange(option.value)}
            backgroundColor={selected ? theme.colors.secondaryContainer : 'transparent'}
            borderRadius={theme.shape.full}
            accessibilityRole="radio"
            accessibilityState={{selected}}
            accessibilityLabel={option.label}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              paddingHorizontal: 16,
              minHeight: 52,
            }}>
            <View
              style={{
                width: 20,
                height: 20,
                borderRadius: 10,
                borderWidth: 2,
                borderColor: selected ? theme.colors.primary : theme.colors.onSurfaceVariant,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              {selected ? (
                <View
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: theme.colors.primary,
                  }}
                />
              ) : null}
            </View>
            {option.icon}
            <View style={{flex: 1}}>
              <AppText
                variant="bodyLarge"
                color={selected ? theme.colors.onSecondaryContainer : theme.colors.onSurface}>
                {option.label}
              </AppText>
              {option.detail ? (
                <AppText
                  variant="bodySmall"
                  color={
                    selected ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant
                  }>
                  {option.detail}
                </AppText>
              ) : null}
            </View>
          </PressableSurface>
        );
      })}
    </View>
  );
}

export function ListRow({
  title,
  subtitle,
  leading,
  trailing,
  onPress,
  onLongPress,
  accessibilityLabel,
  accessibilityHint,
  first: _first = false,
  last: _last = false,
}: {
  title: string;
  subtitle?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  first?: boolean;
  last?: boolean;
}) {
  const theme = useTheme();
  const content = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        paddingHorizontal: 20,
        minHeight: 64,
        paddingVertical: 12,
      }}>
      {leading}
      <View style={{flex: 1, gap: 2}}>
        <AppText variant="bodyLarge" color={theme.colors.onSurface} numberOfLines={2}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText
            variant="bodyMedium"
            color={theme.colors.onSurfaceVariant}
            numberOfLines={2}
            style={typeStyle(theme, 'bodyMedium')}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {trailing}
    </View>
  );

  if (!onPress && !onLongPress) {
    return <Surface level={0} radius={0}>{content}</Surface>;
  }
  return (
    <PressableSurface
      onPress={onPress}
      onLongPress={onLongPress}
      backgroundColor="transparent"
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint}
      style={{borderRadius: 0}}>
      {content}
    </PressableSurface>
  );
}
