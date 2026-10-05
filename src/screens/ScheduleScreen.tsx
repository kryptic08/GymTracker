import React, {useCallback, useState} from 'react';
import {ScrollView, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {useTheme} from '../theme/ThemeProvider';
import {AppText} from '../components/m3/AppText';
import {Button} from '../components/m3/Button';
import {RadioGroup} from '../components/m3/SettingsBits';
import {Chip} from '../components/m3/Inputs';
import {TopAppBar} from '../components/m3/NavigationBar';
import {Card, Divider} from '../components/m3/Surface';
import {useSnackbar} from '../components/m3/Snackbar';
import {Calendar, DayStatus, shortLabel} from '../components/calendar/Calendar';
import {useAppStore} from '../store/AppStore';
import {ScheduleValue, WEEKDAY_KEYS, WeekdayKey} from '../types/workout';
import {WEEKDAYS_LONG, formatLongDate, monthOf, todayKey} from '../utils/dateUtils';
import {templateIdForDate} from '../store/selectors';
import {ScreenNav} from '../navigation/types';

export function ScheduleScreen({navigation}: {navigation: ScreenNav}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const {data, actions} = useAppStore();
  const snackbar = useSnackbar();

  const today = todayKey();
  const [month, setMonth] = useState(() => monthOf(today));
  const [selected, setSelected] = useState(today);

  const statusFor = useCallback(
    (dateKey: string): DayStatus => {
      const session = data.sessions.find(s => s.date === dateKey);
      const assignment = templateIdForDate(data, dateKey);
      const template = data.templates.find(t => t.id === assignment.value) ?? null;
      return {
        label: template ? shortLabel(template.name) : 'rest',
        completed: session?.status === 'completed',
        inProgress: session?.status === 'in_progress',
        isOverride: assignment.isOverride,
        isRest: assignment.value == null,
        exerciseCount: template?.exercises.length ?? 0,
      };
    },
    [data],
  );

  const overrideValue = data.scheduleOverrides[selected];
  const hasOverride = overrideValue !== undefined;

  const applyToDay = useCallback(
    (value: ScheduleValue) => {
      actions.setDateOverride(selected, value);
      snackbar.show({
        message:
          value === null
            ? `${formatLongDate(selected)} set to rest`
            : `${formatLongDate(selected)} set to ${
                data.templates.find(t => t.id === value)?.name ?? 'template'
              }`,
      });
    },
    [actions, selected, data.templates, snackbar],
  );

  return (
    <View style={{flex: 1, backgroundColor: theme.colors.surface}}>
      <TopAppBar
        title="Schedule"
        onBack={navigation.canGoBack?.() ? navigation.goBack : undefined}
      />
      <ScrollView contentContainerStyle={{paddingBottom: insets.bottom + 32, gap: 16}}>
        <View style={{paddingHorizontal: 16, paddingTop: 8}}>
          <Card>
            <Calendar
              monthKey={month}
              onMonthChange={setMonth}
              selectedDate={selected}
              onSelectDate={setSelected}
              statusFor={statusFor}
            />
          </Card>
          <AppText
            variant="bodySmall"
            color={theme.colors.onSurfaceVariant}
            style={{paddingHorizontal: 4, paddingTop: 8}}>
            A filled day is selected, an outlined one is today. A tick means the
            workout was completed, a dot means it is still in progress, and a small
            mark under the label means the day overrides the weekly plan.
          </AppText>
        </View>

        <View style={{paddingHorizontal: 16, gap: 10}}>
          <AppText variant="titleMedium" color={theme.colors.onSurface}>
            {formatLongDate(selected)}
          </AppText>
          <Card>
            <View style={{gap: 12}}>
              <RadioGroup
                label="This date"
                value={hasOverride ? (overrideValue ?? '__rest') : '__follow'}
                onChange={next => {
                  if (next === '__follow') {
                    actions.clearDateOverride(selected);
                  } else {
                    applyToDay(next === '__rest' ? null : next);
                  }
                }}
                options={[
                  {
                    value: '__follow',
                    label: `Follow weekly plan (${describe(data.schedule[weekdayOfKey(selected)], data)})`,
                  },
                  {value: '__rest', label: 'Rest day'},
                  ...data.templates.map(template => ({
                    value: template.id,
                    label: template.name,
                  })),
                ]}
              />
              {hasOverride ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    padding: 12,
                    borderRadius: theme.shape.medium,
                    backgroundColor: theme.colors.tertiaryContainer,
                  }}>
                  <AppText
                    variant="bodySmall"
                    color={theme.colors.onTertiaryContainer}
                    style={{flex: 1}}>
                    This date is an exception to your weekly plan.
                  </AppText>
                  <Button
                    label="Clear"
                    size="sm"
                    variant="text"
                    onPress={() => actions.clearDateOverride(selected)}
                  />
                </View>
              ) : null}
            </View>
          </Card>
        </View>

        <View style={{paddingHorizontal: 16, gap: 10}}>
          <AppText variant="titleMedium" color={theme.colors.onSurface}>
            Weekly plan
          </AppText>
          <Card>
            {WEEKDAY_KEYS.map((day, index) => (
              <View key={day}>
                {index > 0 ? <Divider inset={16} /> : null}
                <DayRow
                  name={WEEKDAYS_LONG[day]}
                  value={data.schedule[day]}
                  templates={data.templates.map(t => ({id: t.id, name: t.name}))}
                  onChange={value => actions.setScheduleDay(day, value)}
                />
              </View>
            ))}
          </Card>
          <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
            Changing a weekday affects every week until that date. Dates that already
            have an exception keep their own assignment.
          </AppText>
        </View>
      </ScrollView>
    </View>
  );
}

function DayRow({
  name,
  value,
  templates,
  onChange,
}: {
  name: string;
  value: ScheduleValue;
  templates: {id: string; name: string}[];
  onChange: (value: ScheduleValue) => void;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const current = templates.find(t => t.id === value);

  return (
    <View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          minHeight: 56,
          paddingVertical: 8,
        }}>
        <AppText variant="bodyLarge" color={theme.colors.onSurface} style={{width: 84}}>
          {name}
        </AppText>
        <View style={{flex: 1, alignItems: 'flex-start'}}>
          {current ? (
            <Chip label={current.name} icon="fitness" tone="primary" />
          ) : (
            <Chip label="Rest" icon="bedtime" />
          )}
        </View>
        <Button
          label="Change"
          size="sm"
          variant="text"
          onPress={() => setOpen(v => !v)}
        />
      </View>
      {open ? (
        <View style={{paddingBottom: 12, gap: 6}}>
          <Button
            label={`${name} → Rest`}
            icon="bedtime"
            variant={value === null ? 'tonal' : 'text'}
            onPress={() => {
              onChange(null);
              setOpen(false);
            }}
          />
          {templates.map(template => (
            <Button
              key={template.id}
              label={`${name} → ${template.name}`}
              icon="fitness"
              variant={value === template.id ? 'tonal' : 'text'}
              onPress={() => {
                onChange(template.id);
                setOpen(false);
              }}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function describe(value: ScheduleValue, data: ReturnType<typeof useAppStore>['data']): string {
  if (value === null) {
    return 'rest';
  }
  return data.templates.find(t => t.id === value)?.name.toLowerCase() ?? 'unknown';
}

function weekdayOfKey(key: string): WeekdayKey {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).getDay() as WeekdayKey;
}
