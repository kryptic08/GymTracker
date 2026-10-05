import React, {useMemo} from 'react';
import {StyleProp, View, ViewStyle} from 'react-native';

import {Icon, IconName} from '../../theme/Icon';
import {useTheme} from '../../theme/ThemeProvider';
import {withAlpha} from '../../theme/colorScheme';
import {AppText} from '../m3/AppText';
import {PressableSurface} from '../m3/Surface';
import {LinearProgress} from '../m3/Progress';

export function StatCard({
  label,
  value,
  unit,
  icon,
  delta,
  deltaGoodWhenUp = true,
  tint,
  style,
  onPress,
}: {
  label: string;
  value: string;
  unit?: string;
  icon?: IconName;
  delta?: string;
  deltaGoodWhenUp?: boolean;
  tint?: string;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  const theme = useTheme();
  const accent = tint ?? theme.colors.primary;
  // "Good" depends on the metric: more volume is good, a faster 1RM time is not.
  const numericDelta = delta ? Number(delta.replace(/[^0-9.\-]/g, '')) : null;
  const rising = numericDelta != null && numericDelta > 0;
  const good = rising === deltaGoodWhenUp;
  const deltaTone =
    numericDelta == null || numericDelta === 0
      ? theme.colors.onSurfaceVariant
      : good
      ? theme.colors.primary
      : theme.colors.error;

  const body = (
    <View
      style={[
        {
          flex: 1,
          minWidth: 0,
          gap: 8,
          padding: 16,
          borderRadius: theme.shape.extraLarge,
          backgroundColor: theme.colors.surfaceContainerLow,
          borderWidth: 1,
          borderColor: theme.colors.outlineVariant,
        },
        style,
      ]}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
        {icon ? (
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 12,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: withAlpha(accent, 0.14),
            }}>
            <Icon name={icon} size={16} color={accent} />
          </View>
        ) : null}
        <AppText
          variant="labelMedium"
          color={theme.colors.onSurfaceVariant}
          numberOfLines={1}
          style={{flex: 1, fontWeight: '600'}}>
          {label}
        </AppText>
      </View>
      <View style={{flexDirection: 'row', alignItems: 'baseline', gap: 4}}>
        <AppText variant="headlineSmall" color={theme.colors.onSurface} numberOfLines={1} style={{fontWeight: '700'}}>
          {value}
        </AppText>
        {unit ? (
          <AppText variant="labelMedium" color={theme.colors.onSurfaceVariant} style={{fontWeight: '600'}}>
            {unit}
          </AppText>
        ) : null}
      </View>
      {delta ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            alignSelf: 'flex-start',
            paddingHorizontal: 8,
            paddingVertical: 2,
            borderRadius: theme.shape.full,
            backgroundColor: withAlpha(deltaTone, 0.12),
          }}>
          <Icon
            name="trending-up"
            size={13}
            color={deltaTone}
            style={rising ? undefined : {transform: [{rotate: '90deg'}]}}
          />
          <AppText variant="labelSmall" color={deltaTone} style={{fontWeight: '700'}}>
            {delta}
          </AppText>
        </View>
      ) : null}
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
      borderRadius={theme.shape.extraLarge}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}${unit ? ` ${unit}` : ''}`}
      style={[{flex: 1, minWidth: 0}, style]}>
      {body}
    </PressableSurface>
  );
}

export type BarDatum = {
  label: string;
  value: number;
  highlight?: boolean;
};

/** Compact vertical bar chart. Values are normalised internally. */
export function BarChart({
  data,
  height = 140,
  formatValue = value => String(Math.round(value)),
  style,
  showAxis = true,
}: {
  data: BarDatum[];
  height?: number;
  formatValue?: (value: number) => string;
  style?: StyleProp<ViewStyle>;
  showAxis?: boolean;
}) {
  const theme = useTheme();
  const max = useMemo(() => Math.max(1, ...data.map(d => d.value)), [data]);

  return (
    <View style={[{gap: 6}, style]}>
      <View style={{flexDirection: 'row', alignItems: 'flex-end', gap: 4, height}}>
        {data.map((datum, index) => {
          const ratio = datum.value / max;
          return (
            <View
              key={`${datum.label}-${index}`}
              accessible
              accessibilityLabel={`${datum.label}: ${formatValue(datum.value)}`}
              style={{flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4}}>
              {showAxis ? (
                <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant}>
                  {datum.value > 0 ? formatValue(datum.value) : ''}
                </AppText>
              ) : null}
              <View
                style={{
                  width: '100%',
                  minWidth: 6,
                  height: Math.max(ratio > 0 ? 4 : 2, ratio * (height - (showAxis ? 20 : 0))),
                  borderRadius: 6,
                  backgroundColor: datum.highlight
                    ? theme.colors.primary
                    : withAlpha(theme.colors.primary, 0.34),
                }}
              />
            </View>
          );
        })}
      </View>
      <View style={{flexDirection: 'row', gap: 4}}>
        {data.map((datum, index) => (
          <AppText
            key={`label-${datum.label}-${index}`}
            variant="labelSmall"
            color={theme.colors.onSurfaceVariant}
            numberOfLines={1}
            center
            style={{flex: 1}}>
            {datum.label}
          </AppText>
        ))}
      </View>
    </View>
  );
}

/** Weekly set-completion heat strip: seven cells, one per weekday. */
export function WeekdayHeat({
  values,
  labels,
  size = 26,
}: {
  values: number[];
  labels: string[];
  size?: number;
}) {
  const theme = useTheme();
  const max = Math.max(1, ...values);
  return (
    <View style={{flexDirection: 'row', gap: 6}}>
      {values.map((value, index) => {
        const ratio = value / max;
        return (
          <View key={index} style={{alignItems: 'center', gap: 4}}>
            <View
              accessible
              accessibilityLabel={`${labels[index]}: ${value} sets`}
              style={{
                width: size,
                height: size,
                borderRadius: 8,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor:
                  value === 0
                    ? theme.colors.surfaceContainerHighest
                    : withAlpha(theme.colors.primary, 0.2 + ratio * 0.8),
              }}>
              {value > 0 ? (
                <AppText
                  variant="labelSmall"
                  color={ratio > 0.6 ? theme.colors.onPrimary : theme.colors.onPrimaryContainer}>
                  {value}
                </AppText>
              ) : null}
            </View>
            <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant}>
              {labels[index]}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onAction,
  style,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          paddingHorizontal: 20,
          paddingTop: 22,
          paddingBottom: 10,
        },
        style,
      ]}>
      <View style={{flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10}}>
        <View
          style={{
            width: 4,
            height: 20,
            borderRadius: 2,
            backgroundColor: theme.colors.primary,
          }}
        />
        <View style={{flex: 1, gap: 1}}>
          <AppText variant="titleMedium" color={theme.colors.onSurface} style={{fontWeight: '700', fontSize: 17}}>
            {title}
          </AppText>
          {subtitle ? (
            <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
      </View>
      {actionLabel ? (
        <PressableSurface
          onPress={onAction}
          backgroundColor={theme.colors.surfaceContainerHigh}
          borderless={false}
          borderRadius={theme.shape.full}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={{paddingHorizontal: 12, paddingVertical: 6}}>
          <AppText variant="labelMedium" color={theme.colors.primary} style={{fontWeight: '700'}}>
            {actionLabel}
          </AppText>
        </PressableSurface>
      ) : null}
    </View>
  );
}

export function ProgressStatRow({
  label,
  caption,
  ratio,
  trailing,
}: {
  label: string;
  caption?: string;
  ratio: number;
  trailing?: string;
}) {
  const theme = useTheme();
  return (
    <View style={{gap: 6, paddingHorizontal: 20, paddingVertical: 8}}>
      <View style={{flexDirection: 'row', justifyContent: 'space-between', gap: 12}}>
        <AppText variant="bodyLarge" color={theme.colors.onSurface} numberOfLines={1} style={{flex: 1}}>
          {label}
        </AppText>
        {trailing ? (
          <AppText variant="labelLarge" color={theme.colors.onSurfaceVariant}>
            {trailing}
          </AppText>
        ) : null}
      </View>
      <LinearProgress progress={ratio} />
      {caption ? (
        <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
          {caption}
        </AppText>
      ) : null}
    </View>
  );
}
