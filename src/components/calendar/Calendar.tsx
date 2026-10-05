import React, {useMemo} from 'react';
import {StyleProp, View, ViewStyle} from 'react-native';

import {Icon} from '../../theme/Icon';
import {useTheme} from '../../theme/ThemeProvider';
import {withAlpha} from '../../theme/colorScheme';
import {
  WEEKDAYS_MIN,
  formatMonthYear,
  fourWeekGrid,
  monthGrid,
  monthOf,
  todayKey,
} from '../../utils/dateUtils';
import {IconButton} from '../m3/Button';
import {AppText} from '../m3/AppText';
import {PressableSurface} from '../m3/Surface';

export type DayStatus = {
  /** Short label under the number, e.g. PUSH / PULL / REST. */
  label: string;
  completed: boolean;
  inProgress: boolean;
  /** True when this date has an explicit per-date override. */
  isOverride: boolean;
  isRest: boolean;
  exerciseCount: number;
};

export type CalendarProps = {
  monthKey: string;
  onMonthChange: (monthKey: string) => void;
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  statusFor: (dateKey: string) => DayStatus;
  /** 'month' (6x7) or '4x7' (4 weeks compact) */
  mode?: 'month' | '4x7';
  /** Renders every date in the grid; used to decide the min height. */
  style?: StyleProp<ViewStyle>;
};

/**
 * Material 3 calendar grid (supports full month 6x7 or compact 4x7 mode).
 */
export function Calendar({
  monthKey,
  onMonthChange,
  selectedDate,
  onSelectDate,
  statusFor,
  mode = 'month',
  style,
}: CalendarProps) {
  const theme = useTheme();
  const today = todayKey();
  const cells = useMemo(
    () => (mode === '4x7' ? fourWeekGrid(selectedDate || today) : monthGrid(monthKey)),
    [mode, selectedDate, today, monthKey],
  );
  const currentMonth = monthOf(today);

  const shift = (delta: number) => {
    const [y, m] = monthKey.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    onMonthChange(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  return (
    <View style={[{gap: 10}, style]}>
      {/* ── Header Toolbar ── */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 2,
          paddingBottom: 4,
        }}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
          <View
            style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: theme.shape.full,
              backgroundColor: theme.colors.surfaceContainerHigh,
            }}>
            <AppText variant="titleMedium" color={theme.colors.onSurface} style={{fontWeight: '700'}}>
              {formatMonthYear(monthKey)}
            </AppText>
          </View>
        </View>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
          {monthKey !== currentMonth ? (
            <PressableSurface
              onPress={() => onMonthChange(currentMonth)}
              backgroundColor={theme.colors.secondaryContainer}
              borderRadius={theme.shape.full}
              style={{paddingHorizontal: 12, paddingVertical: 6}}>
              <AppText variant="labelMedium" color={theme.colors.onSecondaryContainer} style={{fontWeight: '600'}}>
                Today
              </AppText>
            </PressableSurface>
          ) : null}
          <IconButton
            icon="chevron-left"
            size={20}
            onPress={() => shift(-1)}
            accessibilityLabel="Previous month"
          />
          <IconButton
            icon="chevron-right"
            size={20}
            onPress={() => shift(1)}
            accessibilityLabel="Next month"
          />
        </View>
      </View>

      {/* ── Weekday Header Row ── */}
      <View style={{flexDirection: 'row', gap: 2}}>
        {WEEKDAYS_MIN.map((label, index) => (
          <View
            key={label + index}
            style={{
              flex: 1,
              alignItems: 'center',
              paddingVertical: 4,
              borderRadius: 8,
              backgroundColor: withAlpha(theme.colors.surfaceContainerHighest, 0.4),
            }}>
            <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant} style={{fontWeight: '700', fontSize: 11}}>
              {label}
            </AppText>
          </View>
        ))}
      </View>

      {/* ── Grid Cells ── */}
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 0}}>
        {cells.map(dateKey => (
          <DayCell
            key={dateKey}
            dateKey={dateKey}
            inMonth={monthOf(dateKey) === monthKey}
            isToday={dateKey === today}
            isSelected={dateKey === selectedDate}
            status={statusFor(dateKey)}
            onPress={() => onSelectDate(dateKey)}
          />
        ))}
      </View>
    </View>
  );
}

function DayCell({
  dateKey,
  inMonth,
  isToday,
  isSelected,
  status,
  onPress,
}: {
  dateKey: string;
  inMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  status: DayStatus;
  onPress: () => void;
}) {
  const theme = useTheme();
  const day = Number(dateKey.slice(8, 10));
  const {colors} = theme;

  // Material 3 Expressive: Use solid backgrounds and high contrast colors instead of borders.
  let background = 'transparent';
  let numberColor = colors.onSurface;
  let labelColor = colors.onSurfaceVariant;

  if (isSelected) {
    background = colors.primary;
    numberColor = colors.onPrimary;
    labelColor = withAlpha(colors.onPrimary, 0.9);
  } else if (isToday) {
    background = colors.primaryContainer;
    numberColor = colors.onPrimaryContainer;
    labelColor = colors.onPrimaryContainer;
  } else if (status.completed) {
    background = colors.secondaryContainer;
    numberColor = colors.onSecondaryContainer;
    labelColor = colors.onSecondaryContainer;
  }

  if (!inMonth && !isSelected && !isToday) {
    numberColor = withAlpha(colors.onSurface, 0.3);
    labelColor = withAlpha(colors.onSurface, 0.22);
  }

  const statusLabel = status.completed
    ? 'Completed'
    : status.inProgress
    ? 'In progress'
    : status.isRest
    ? 'Rest day'
    : status.label;

  return (
    <View style={{width: `${100 / 7}%`, padding: 2}}>
      <PressableSurface
        onPress={onPress}
        backgroundColor={background}
        borderRadius={999}
        borderless
        elevation={0}
        accessibilityRole="button"
        accessibilityLabel={`${dateKey}, ${statusLabel}`}
        accessibilityState={{selected: isSelected}}
        style={{
          paddingVertical: 8,
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: 56,
        }}>
        <AppText
          variant="titleMedium"
          color={numberColor}
          style={{fontWeight: isToday || isSelected || status.completed ? '700' : '400', fontSize: 14}}>
          {day}
        </AppText>
        
        <View style={{ height: 14, justifyContent: 'center', alignItems: 'center', marginTop: 2 }}>
          {status.completed ? (
             <Icon name="check" size={12} color={numberColor} />
          ) : status.inProgress ? (
             <View style={{width: 6, height: 6, borderRadius: 3, backgroundColor: colors.tertiary}} />
          ) : (
             <AppText
               variant="labelSmall"
               color={labelColor}
               numberOfLines={1}
               style={{
                 fontSize: 9,
                 fontWeight: isSelected || status.completed ? '700' : '600',
                 letterSpacing: 0.3,
                 maxWidth: 42,
                 textAlign: 'center',
               }}>
               {status.label === 'rest' ? '' : status.label}
             </AppText>
          )}
        </View>

        {status.isOverride ? (
          <View
            style={{
              position: 'absolute',
              top: 6,
              right: '25%',
              width: 4,
              height: 4,
              borderRadius: 2,
              backgroundColor: numberColor,
            }}
          />
        ) : null}
      </PressableSurface>
    </View>
  );
}

/** Abbreviates a template name to fit a calendar cell. */
export function shortLabel(name: string): string {
  const upper = name.toUpperCase();
  if (upper.length <= 5) {
    return upper;
  }
  return upper.slice(0, 5);
}
