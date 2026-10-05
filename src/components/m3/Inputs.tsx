import React, {useMemo, useState} from 'react';
import {
  NativeSyntheticEvent,
  StyleProp,
  Switch as RNSwitch,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';

import {Icon, IconName} from '../../theme/Icon';
import {typeStyle, useTheme} from '../../theme/ThemeProvider';
import {STATE_DISABLED, withAlpha} from '../../theme/colorScheme';
import {numpadFont} from '../../theme/typography';
import {AppText} from './AppText';
import {PressableSurface} from './Surface';

/* ── Text field ─────────────────────────────────────────────────────────── */

export type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label?: string;
  value: string;
  onChangeText: (value: string) => void;
  leadingIcon?: IconName;
  trailing?: React.ReactNode;
  helper?: string;
  errorText?: string;
  style?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<ViewStyle>;
  /** Renders the big numeric entry used while logging a set. */
  numeric?: boolean;
};

export function TextField({
  label,
  value,
  onChangeText,
  leadingIcon,
  trailing,
  helper,
  errorText,
  style,
  inputStyle,
  numeric = false,
  ...rest
}: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);

  const borderColor = errorText
    ? theme.colors.error
    : focused
    ? theme.colors.primary
    : theme.colors.outline;

  return (
    <View style={[{gap: 6}, style]}>
      {label ? (
        <AppText
          variant="labelMedium"
          color={focused ? theme.colors.primary : theme.colors.onSurfaceVariant}>
          {label}
        </AppText>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          minHeight: numeric ? 56 : 56,
          paddingHorizontal: numeric ? 16 : 12,
          borderRadius: theme.shape.small,
          borderWidth: focused || errorText ? 2 : 1,
          borderColor,
          backgroundColor:
            numeric && focused ? theme.colors.surfaceContainerHighest : theme.colors.surface,
        }}>
        {leadingIcon ? (
          <Icon name={leadingIcon} size={20} color={theme.colors.onSurfaceVariant} />
        ) : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholderTextColor={withAlpha(theme.colors.onSurfaceVariant, 0.6)}
          selectionColor={theme.colors.primary}
          underlineColorAndroid="transparent"
          {...rest}
          style={[
            numeric ? numpadFont : typeStyle(theme, 'bodyLarge'),
            {flex: 1, color: theme.colors.onSurface, paddingVertical: 12},
            inputStyle,
          ]}
        />
        {trailing}
      </View>
      {errorText ? (
        <AppText variant="bodySmall" color={theme.colors.error}>
          {errorText}
        </AppText>
      ) : helper ? (
        <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
          {helper}
        </AppText>
      ) : null}
    </View>
  );
}

/** Compact numeric stepper used for sets, reps and rest durations. */
export function NumberStepper({
  value,
  onChange,
  step = 1,
  min = 0,
  max = 9999,
  label,
  suffix,
  width = 96,
}: {
  value: number;
  onChange: (value: number) => void;
  step?: number;
  min?: number;
  max?: number;
  label?: string;
  suffix?: string;
  width?: number;
}) {
  const theme = useTheme();
  const clamp = (next: number) => Math.min(max, Math.max(min, next));
  return (
    <View style={{gap: 4}}>
      {label ? (
        <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant}>
          {label}
        </AppText>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          height: 48,
          borderRadius: theme.shape.small,
          borderWidth: 1,
          borderColor: theme.colors.outline,
          backgroundColor: theme.colors.surface,
          overflow: 'hidden',
        }}>
        <PressableSurface
          onPress={() => onChange(clamp(value - step))}
          backgroundColor="transparent"
          borderless
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label ?? 'value'}`}
          style={{width: 40, height: 48, alignItems: 'center', justifyContent: 'center'}}>
          <Icon name="remove" size={20} color={theme.colors.onSurfaceVariant} />
        </PressableSurface>
        <View style={{flex: 1, alignItems: 'center'}}>
          <AppText
            variant="titleMedium"
            color={theme.colors.onSurface}
            numberOfLines={1}
            style={{textAlign: 'center'}}>
            {Number.isInteger(value) ? value : value.toFixed(1)}
            {suffix ? ` ${suffix}` : ''}
          </AppText>
        </View>
        <PressableSurface
          onPress={() => onChange(clamp(value + step))}
          backgroundColor="transparent"
          borderless
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label ?? 'value'}`}
          style={{width: 40, height: 48, alignItems: 'center', justifyContent: 'center'}}>
          <Icon name="add" size={20} color={theme.colors.onSurfaceVariant} />
        </PressableSurface>
      </View>
      <View style={{height: 0, width}} pointerEvents="none" />
    </View>
  );
}

/* ── Switch ──────────────────────────────────────────────────────────────── */

export function Switch({
  value,
  onValueChange,
  disabled = false,
  accessibilityLabel,
}: {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  const theme = useTheme();
  return (
    <RNSwitch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      trackColor={{
        false: withAlpha(theme.colors.onSurface, 0.12),
        true: theme.colors.primary,
      }}
      thumbColor={
        disabled
          ? withAlpha(theme.colors.onSurface, STATE_DISABLED)
          : value
          ? theme.colors.onPrimary
          : theme.colors.outline
      }
    />
  );
}

export function SwitchRow({
  title,
  subtitle,
  value,
  onValueChange,
  icon,
  disabled,
}: {
  title: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  icon?: IconName;
  disabled?: boolean;
}) {
  const theme = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        paddingHorizontal: 20,
        minHeight: 64,
        paddingVertical: 12,
      }}>
      {icon ? <Icon name={icon} size={22} color={theme.colors.onSurfaceVariant} /> : null}
      <View style={{flex: 1, gap: 2}}>
        <AppText
          variant="bodyLarge"
          color={disabled ? withAlpha(theme.colors.onSurface, STATE_DISABLED) : theme.colors.onSurface}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        accessibilityLabel={title}
      />
    </View>
  );
}

/* ── Segmented buttons ───────────────────────────────────────────────────── */

export type SegmentOption<T extends string> = {
  value: T;
  label: string;
  icon?: IconName;
};

export function SegmentedButtons<T extends string>({
  options,
  value,
  onChange,
  style,
  dense = false,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
  dense?: boolean;
}) {
  const theme = useTheme();
  const [selected, setSelected] = useState<T | null>(null);
  // The caller's value is authoritative; `selected` only drives the scale pop.
  void selected;
  void setSelected;

  return (
    <View
      style={[
        {
          flexDirection: 'row',
          borderRadius: theme.shape.full,
          borderWidth: 1,
          borderColor: theme.colors.outline,
          overflow: 'hidden',
        },
        style,
      ]}>
      {options.map((option, index) => {
        const active = option.value === value;
        return (
          <PressableSurface
            key={option.value}
            onPress={() => onChange(option.value)}
            backgroundColor={active ? theme.colors.secondaryContainer : 'transparent'}
            borderWidth={index === 0 ? 0 : 1}
            borderColor={theme.colors.outline}
            borderless
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{selected: active}}
            style={{
              flex: 1,
              minHeight: dense ? 40 : 48,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              gap: 6,
              paddingHorizontal: 8,
            }}>
            {option.icon ? (
              <Icon
                name={option.icon}
                size={18}
                color={active ? theme.colors.onSecondaryContainer : theme.colors.onSurface}
                filled={active}
              />
            ) : null}
            <AppText
              variant="labelLarge"
              color={active ? theme.colors.onSecondaryContainer : theme.colors.onSurface}
              numberOfLines={1}>
              {option.label}
            </AppText>
          </PressableSurface>
        );
      })}
    </View>
  );
}

/* ── Checkbox / chips ────────────────────────────────────────────────────── */

export function Checkbox({
  checked,
  onToggle,
  label,
  disabled,
  showLabel = true,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
  disabled?: boolean;
  /** Set false in dense rows: the label stays for screen readers only. */
  showLabel?: boolean;
}) {
  const theme = useTheme();
  return (
    <PressableSurface
      onPress={onToggle}
      backgroundColor="transparent"
      borderless
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{checked, disabled}}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: showLabel ? 12 : 0,
        minHeight: 48,
        paddingHorizontal: showLabel ? 0 : 12,
      }}>
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 3,
          borderWidth: 2,
          borderColor: checked ? theme.colors.primary : theme.colors.onSurfaceVariant,
          backgroundColor: checked ? theme.colors.primary : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {checked ? (
          <Icon name="check" size={15} color={theme.colors.onPrimary} />
        ) : null}
      </View>
      {showLabel ? (
        <AppText variant="bodyLarge" color={theme.colors.onSurface}>
          {label}
        </AppText>
      ) : null}
    </PressableSurface>
  );
}

export function Chip({
  label,
  icon,
  selected = false,
  onPress,
  tone = 'neutral',
}: {
  label: string;
  icon?: IconName;
  selected?: boolean;
  onPress?: () => void;
  tone?: 'neutral' | 'primary';
}) {
  const theme = useTheme();
  const background =
    selected || tone === 'primary'
      ? theme.colors.secondaryContainer
      : theme.colors.surfaceContainerHigh;
  const foreground = selected || tone === 'primary'
    ? theme.colors.onSecondaryContainer
    : theme.colors.onSurfaceVariant;

  const body = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        height: 32,
        paddingHorizontal: 12,
        borderRadius: theme.shape.full,
        backgroundColor: background,
      }}>
      {icon ? <Icon name={icon} size={15} color={foreground} filled={selected} /> : null}
      <AppText variant="labelMedium" color={foreground} numberOfLines={1} style={{fontWeight: '700'}}>
        {label}
      </AppText>
    </View>
  );

  if (!onPress) {
    return body;
  }
  return (
    <PressableSurface
      onPress={onPress}
      backgroundColor="transparent"
      borderless
      borderRadius={theme.shape.full}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{selected}}
      style={{borderRadius: theme.shape.full}}>
      {body}
    </PressableSurface>
  );
}

/* ── Slider (Material 3 continuous slider) ───────────────────────────────── */

export function Slider({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  label,
  valueLabel,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label: string;
  valueLabel?: string;
}) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const ratio = useMemo(() => {
    if (max <= min) {
      return 0;
    }
    return Math.min(1, Math.max(0, (value - min) / (max - min)));
  }, [value, min, max]);

  const onTouch = (event: NativeSyntheticEvent<{locationX: number}>) => {
    if (width <= 0) {
      return;
    }
    const next = min + (event.nativeEvent.locationX / width) * (max - min);
    const snapped = Math.round(next / step) * step;
    onChange(Math.min(max, Math.max(min, Number(snapped.toFixed(2)))));
  };

  return (
    <View
      style={{gap: 4, paddingHorizontal: 4}}
      onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
        <AppText variant="labelLarge" color={theme.colors.onSurfaceVariant}>
          {label}
        </AppText>
        <AppText variant="labelLarge" color={theme.colors.primary}>
          {valueLabel ?? value}
        </AppText>
      </View>
      <View
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={onTouch}
        onResponderMove={onTouch}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{min, max, now: value}}
        style={{height: 40, justifyContent: 'center'}}>
        <View
          style={{
            height: 16,
            borderRadius: 8,
            backgroundColor: theme.colors.surfaceContainerHighest,
            overflow: 'hidden',
          }}>
          <View
            style={{
              width: `${ratio * 100}%`,
              height: '100%',
              backgroundColor: theme.colors.primary,
            }}
          />
        </View>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: Math.max(0, ratio * width - 10),
            width: 20,
            height: 20,
            borderRadius: 10,
            backgroundColor: theme.colors.primary,
            borderWidth: 2,
            borderColor: theme.colors.surface,
          }}
        />
      </View>
    </View>
  );
}
