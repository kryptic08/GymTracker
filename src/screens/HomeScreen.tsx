import React, {useCallback, useMemo, useState} from 'react';
import {RefreshControl, ScrollView, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Icon} from '../theme/Icon';
import {useTheme} from '../theme/ThemeProvider';
import {withAlpha} from '../theme/colorScheme';
import {AppText} from '../components/m3/AppText';
import {Button} from '../components/m3/Button';
import {Chip, TextField} from '../components/m3/Inputs';
import {TopAppBar} from '../components/m3/NavigationBar';
import {Card, Divider, PressableSurface} from '../components/m3/Surface';
import {Dialog} from '../components/m3/Sheet';
import {Skeleton} from '../components/m3/Progress';
import {StatCard, SectionHeader} from '../components/summary/Stats';
import {RestTimerBar} from '../components/workout/RestTimer';
import {Calendar, DayStatus, shortLabel} from '../components/calendar/Calendar';
import {useAppStore, useSettings} from '../store/AppStore';
import {useWorkoutActions} from '../store/useWorkoutActions';
import {
  completedSessions,
  recentSessions,
  personalRecordsOn,
  sessionForDate,
  templateForDate,
  templateIdForDate,
} from '../store/selectors';
import {
  diffDays,
  formatDuration,
  formatLongDate,
  greetingFor,
  monthOf,
  pluralize,
  todayKey,
} from '../utils/dateUtils';
import {calculateTotalReps, calculateWorkoutDuration, sessionProgress} from '../utils/calculations';
import {describeSessionProgress, relativeDayLabel, summariseSession} from '../utils/workoutSummary';
import {unitLabel} from '../utils/weightUtils';
import {bodyWeightKg} from '../store/selectors';
import {Template, Session} from '../navigation/types';

export function HomeScreen({
  navigation,
}: {
  navigation: {navigate: (screen: string, params?: object) => void};
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const {data, hydrated} = useAppStore();
  const settings = useSettings();
  const workout = useWorkoutActions();
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddName, setQuickAddName] = useState('');

  const today = todayKey();
  const [calMonth, setCalMonth] = useState(() => monthOf(today));
  const [calSelected, setCalSelected] = useState(today);
  const session = sessionForDate(data, today);
  const template = templateForDate(data, today);
  const isRestDay = template == null;

  /** Status callback for the month calendar grid. */
  const calStatusFor = useCallback(
    (dateKey: string): DayStatus => {
      const daySession = data.sessions.find(s => s.date === dateKey);
      const assignment = templateIdForDate(data, dateKey);
      const tpl = data.templates.find(t => t.id === assignment.value) ?? null;
      return {
        label: tpl ? shortLabel(tpl.name) : 'rest',
        completed: daySession?.status === 'completed',
        inProgress: daySession?.status === 'in_progress',
        isOverride: assignment.isOverride,
        isRest: assignment.value == null,
        exerciseCount: tpl?.exercises.length ?? 0,
      };
    },
    [data],
  );

  /** Handle tapping a date on the calendar. */
  const onCalendarDayPress = useCallback(
    (dateKey: string) => {
      setCalSelected(dateKey);
      const daySession = data.sessions.find(s => s.date === dateKey);
      if (daySession?.status === 'completed') {
        navigation.navigate('Summary', {sessionId: daySession.id});
      } else if (daySession?.status === 'in_progress') {
        navigation.navigate('Workout', {sessionId: daySession.id});
      } else {
        const tplForDay = templateForDate(data, dateKey);
        if (tplForDay) {
          navigation.navigate('SessionPreview', {date: dateKey});
        }
      }
    },
    [data, navigation],
  );

  const done = completedSessions(data);
  const recent = recentSessions(data, 3);
  const weekSessions = useMemo(
    () =>
      done.filter(s => {
        const delta = diffDays(today, s.date);
        return delta >= 0 && delta < 7;
      }),
    [done, today],
  );

  const weekTotals = useMemo(() => {
    let sets = 0;
    let reps = 0;
    let seconds = 0;
    for (const s of weekSessions) {
      const p = sessionProgress(s);
      sets += p.completedSets;
      reps += calculateTotalReps(s.exercises.flatMap(e => e.sets));
      seconds += calculateWorkoutDuration(s);
    }
    return {sets, reps, seconds};
  }, [weekSessions]);

  const startToday = useCallback(() => {
    const created = workout.startSession(today);
    navigation.navigate('Workout', {sessionId: created.id});
  }, [workout, today, navigation]);

  const onCardPress = useCallback(() => {
    if (session) {
      navigation.navigate('Workout', {sessionId: session.id});
    } else if (template) {
      navigation.navigate('SessionPreview', {date: today});
    }
  }, [session, template, today, navigation]);

  const onQuickAdd = useCallback(() => {
    const name = quickAddName.trim();
    if (!name) {
      return;
    }
    const created = workout.startAdHocSession(today, name);
    setQuickAddName('');
    setQuickAddOpen(false);
    navigation.navigate('Workout', {sessionId: created.id});
  }, [quickAddName, workout, today, navigation]);

  return (
    <View style={{flex: 1, backgroundColor: theme.colors.surface}}>
      <TopAppBar
        large
        title={greetingFor(new Date(), settings.profileName)}
        subtitle={formatLongDate(today)}
        actions={[
          {
            icon: 'calendar-today',
            label: 'Schedule',
            onPress: () => navigation.navigate('Schedule'),
          },
          {
            icon: 'settings',
            label: 'Settings',
            onPress: () => navigation.navigate('Settings'),
          },
        ]}
      />

      <ScrollView
        contentContainerStyle={{
          paddingTop: 8,
          paddingBottom: insets.bottom + 96,
        }}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={() => {}} tintColor={theme.colors.primary} />
        }>
        {!hydrated ? (
          <View style={{paddingHorizontal: 20, gap: 12}}>
            <Skeleton height={28} width="60%" />
            <Skeleton height={140} />
            <Skeleton height={140} />
          </View>
        ) : (
          <>
            <RestTimerBar restSeconds={settings.defaultRestSeconds} />

            {/* ── Today's Workout Card ── */}
            <View style={{paddingHorizontal: 16, paddingTop: 4}}>
              {session ? (
                <ActiveSessionCard
                  session={session}
                  onPress={onCardPress}
                  onFinish={() => {
                    workout.finishSession(session.id);
                    navigation.navigate('Summary', {sessionId: session.id});
                  }}
                />
              ) : (
                <PlannedWorkoutCard
                  template={template}
                  isRestDay={isRestDay}
                  weekCount={weekSessions.length}
                  onPress={onCardPress}
                  onStart={startToday}
                  onAddExercise={() => setQuickAddOpen(true)}
                />
              )}
            </View>

            {/* ── Progress / Stats (This week) ── */}
            <SectionHeader
              title="This week"
              subtitle={`${done.length === 0 ? 'No' : weekSessions.length} workout${
                weekSessions.length === 1 ? '' : 's'
              } in the last 7 days`}
            />
            <View style={{paddingHorizontal: 20, gap: 10}}>
              <View style={{flexDirection: 'row', gap: 10}}>
                <StatCard
                  label="Sessions"
                  value={String(weekSessions.length)}
                  icon="calendar-today"
                />
                <StatCard label="Sets" value={String(weekTotals.sets)} icon="fitness" />
                <StatCard
                  label="Time"
                  value={formatDuration(weekTotals.seconds)}
                  icon="timer"
                />
              </View>
            </View>

            {/* ── 4x7 Calendar Grid (Below Progress Time) ── */}
            <SectionHeader
              title="Calendar"
              subtitle="4-week schedule overview"
              actionLabel="Full Schedule →"
              onAction={() => navigation.navigate('Schedule')}
            />
            <View style={{paddingHorizontal: 16}}>
              <Card>
                <Calendar
                  mode="4x7"
                  monthKey={calMonth}
                  onMonthChange={setCalMonth}
                  selectedDate={calSelected}
                  onSelectDate={onCalendarDayPress}
                  statusFor={calStatusFor}
                />
              </Card>
            </View>

            <SectionHeader
              title="Recent workouts"
              actionLabel="All history"
              onAction={() => navigation.navigate('History')}
            />
            {recent.length === 0 ? (
              <View style={{paddingHorizontal: 20}}>
                <Card>
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 14}}>
                    <Icon name="history" size={22} color={theme.colors.onSurfaceVariant} />
                    <View style={{flex: 1, gap: 2}}>
                      <AppText variant="bodyLarge" color={theme.colors.onSurface}>
                        Nothing logged yet
                      </AppText>
                      <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
                        Finish a workout and it will show up here.
                      </AppText>
                    </View>
                  </View>
                </Card>
              </View>
            ) : (
              <View style={{paddingHorizontal: 16, gap: 8}}>
                {recent.map(item => (
                  <RecentRow
                    key={item.id}
                    session={item}
                    today={today}
                    onPress={() => navigation.navigate('Summary', {sessionId: item.id})}
                  />
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>

      <Dialog
        visible={quickAddOpen}
        onDismiss={() => setQuickAddOpen(false)}
        title="Add a one-off exercise"
        subtitle="Trains a movement that is not in today's template. Saved into this session only."
        confirmLabel="Start"
        onConfirm={onQuickAdd}>
        <TextField
          label="Exercise name"
          value={quickAddName}
          onChangeText={setQuickAddName}
          autoFocus
          placeholder="e.g. Cable fly"
          returnKeyType="done"
          onSubmitEditing={onQuickAdd}
        />
      </Dialog>
    </View>
  );
}

function ActiveSessionCard({
  session,
  onPress,
  onFinish,
}: {
  session: Session;
  onPress: () => void;
  onFinish: () => void;
}) {
  const theme = useTheme();
  const progress = sessionProgress(session);
  const elapsed = calculateWorkoutDuration(session);
  const ratio = progress.totalSets > 0 ? progress.completedSets / progress.totalSets : 0;

  return (
    <View
      style={{
        borderRadius: theme.shape.extraLarge,
        backgroundColor: theme.colors.primaryContainer,
        overflow: 'hidden',
      }}>
      <PressableSurface
        onPress={onPress}
        backgroundColor="transparent"
        borderless
        accessibilityRole="button"
        accessibilityLabel="Resume workout"
        style={{padding: 20, gap: 12}}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
          <Chip
            label={session.status === 'in_progress' ? 'In progress' : 'Not started'}
            icon="play"
            tone="primary"
          />
          <View style={{flex: 1}} />
          <AppText variant="labelLarge" color={theme.colors.onPrimaryContainer}>
            {formatDuration(elapsed)}
          </AppText>
        </View>
        <AppText variant="headlineSmall" color={theme.colors.onPrimaryContainer}>
          {session.templateName}
        </AppText>
        <AppText variant="bodyMedium" color={theme.colors.onPrimaryContainer}>
          {progress.completedSets} of {progress.totalSets}{' '}
          {pluralize(progress.totalSets, 'set')} · {progress.doneExercises}/
          {progress.totalExercises} exercises
        </AppText>
        <View
          style={{
            height: 6,
            borderRadius: 3,
            backgroundColor: withAlpha(theme.colors.onPrimaryContainer, 0.2),
            overflow: 'hidden',
          }}>
          <View
            style={{
              width: `${Math.round(ratio * 100)}%`,
              height: '100%',
              backgroundColor: theme.colors.onPrimaryContainer,
            }}
          />
        </View>
      </PressableSurface>
      <Divider />
      <View style={{flexDirection: 'row', gap: 10, padding: 12}}>
        <Button
          label="Resume"
          icon="play"
          onPress={onPress}
          style={{flex: 1}}
        />
        <Button
          label="Finish"
          icon="check"
          variant="tonal"
          onPress={onFinish}
          style={{flex: 1}}
        />
      </View>
    </View>
  );
}

function PlannedWorkoutCard({
  template,
  isRestDay,
  weekCount,
  onPress,
  onStart,
  onAddExercise,
}: {
  template: Template | null;
  isRestDay: boolean;
  weekCount: number;
  onPress: () => void;
  onStart: () => void;
  onAddExercise: () => void;
}) {
  const theme = useTheme();
  const settings = useSettings();

  if (isRestDay || !template) {
    return (
      <Card style={{gap: 14}}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 14,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: theme.colors.secondaryContainer,
            }}>
            <Icon name="bedtime" size={22} color={theme.colors.onSecondaryContainer} />
          </View>
          <View style={{flex: 1, gap: 2}}>
            <AppText variant="titleLarge" color={theme.colors.onSurface}>
              Rest day
            </AppText>
            <AppText variant="bodyMedium" color={theme.colors.onSurfaceVariant}>
              Recovery is part of the programme.
            </AppText>
          </View>
        </View>
        <View style={{flexDirection: 'row', gap: 10}}>
          <Button
            label="Train anyway"
            icon="fitness"
            variant="tonal"
            onPress={onStart}
            style={{flex: 1}}
          />
          <Button
            label="One-off"
            icon="add"
            variant="text"
            onPress={onAddExercise}
            style={{flex: 1}}
          />
        </View>
      </Card>
    );
  }

  const exerciseCount = template.exercises.length;
  const totalSets = template.exercises.reduce(
    (sum: number, entry) => sum + entry.sets,
    0,
  );
  const restTotal = template.exercises.reduce(
    (sum: number, entry) => sum + entry.restSeconds,
    0,
  );

  return (
    <View
      style={{
        borderRadius: theme.shape.extraLarge,
        backgroundColor: theme.colors.surfaceContainer,
        overflow: 'hidden',
      }}>
      <PressableSurface
        onPress={onPress}
        backgroundColor="transparent"
        borderless
        accessibilityRole="button"
        accessibilityLabel={`${template.name} template, ${exerciseCount} exercises`}
        style={{padding: 20, gap: 10}}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
          <Chip label="Today" icon="calendar-today-filled" tone="primary" />
          <View style={{flex: 1}} />
          <AppText variant="labelMedium" color={theme.colors.onSurfaceVariant}>
            {template.muscleSummary.join(' · ') || 'Custom'}
          </AppText>
        </View>
        <AppText variant="headlineSmall" color={theme.colors.onSurface}>
          {template.name}
        </AppText>
        <View style={{flexDirection: 'row', gap: 16, flexWrap: 'wrap'}}>
          <MetaBit icon="fitness" label={`${exerciseCount} ${pluralize(exerciseCount, 'exercise')}`} />
          <MetaBit icon="repeat" label={`${totalSets} ${pluralize(totalSets, 'set')}`} />
          <MetaBit
            icon="timer"
            label={`${Math.round(restTotal / 60)} min rest budget`}
          />
          <MetaBit
            icon="scale"
            label={unitLabel(settings.preferredUnit).toUpperCase()}
          />
        </View>
      </PressableSurface>
      <Divider />
      <View style={{flexDirection: 'row', gap: 10, padding: 12}}>
        <Button label="Start workout" icon="play" onPress={onStart} style={{flex: 1}} />
        <Button
          label="Preview"
          icon="search"
          variant="tonal"
          onPress={onPress}
          style={{flex: 1}}
        />
      </View>
      {weekCount > 0 ? (
        <View style={{paddingHorizontal: 20, paddingBottom: 12}}>
          <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
            {weekCount === 1
              ? 'You already trained once this week.'
              : `You have trained ${weekCount} times this week.`}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

function MetaBit({icon, label}: {icon: Parameters<typeof Icon>[0]['name']; label: string}) {
  const theme = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: theme.shape.full,
        backgroundColor: theme.colors.surfaceContainerHigh,
      }}>
      <Icon name={icon} size={14} color={theme.colors.onSurfaceVariant} />
      <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant} style={{fontWeight: '600'}}>
        {label}
      </AppText>
    </View>
  );
}

function RecentRow({
  session,
  today,
  onPress,
}: {
  session: Session;
  today: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  const {data} = useAppStore();
  const totals = useMemo(
    () => summariseSession(session, bodyWeightKg(data.settings)),
    [session, data.settings],
  );
  const prCount = useMemo(() => personalRecordsOn(data, session), [data, session]);

  return (
    <PressableSurface
      onPress={onPress}
      backgroundColor={theme.colors.surfaceContainer}
      borderRadius={theme.shape.extraLarge}
      accessibilityRole="button"
      accessibilityLabel={`${session.templateName} on ${session.date}`}
      style={{padding: 16, gap: 10}}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 14,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.colors.secondaryContainer,
          }}>
          <Icon name="fitness" size={20} color={theme.colors.onSecondaryContainer} />
        </View>
        <View style={{flex: 1, gap: 2}}>
          <AppText variant="titleMedium" color={theme.colors.onSurface} numberOfLines={1} style={{fontWeight: '700'}}>
            {session.templateName}
          </AppText>
          <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
            {relativeDayLabel(session.date, today)}
          </AppText>
        </View>
        {prCount > 0 ? <Chip label={`${prCount} PR`} icon="emoji-events" tone="primary" /> : null}
      </View>
      <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
        <View
          style={{
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: theme.shape.full,
            backgroundColor: theme.colors.surfaceContainerHigh,
          }}>
          <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant} style={{fontWeight: '600'}}>
            {describeSessionProgress(session)}
          </AppText>
        </View>
        <View
          style={{
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: theme.shape.full,
            backgroundColor: theme.colors.surfaceContainerHigh,
          }}>
          <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant} style={{fontWeight: '600'}}>
            {formatVolumeShort(totals.volumeValue, totals.volumeUnit)}
          </AppText>
        </View>
        {totals.calories > 0 ? (
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: theme.shape.full,
              backgroundColor: theme.colors.surfaceContainerHigh,
            }}>
            <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant} style={{fontWeight: '600'}}>
              ~{totals.calories} kcal
            </AppText>
          </View>
        ) : null}
      </View>
    </PressableSurface>
  );
}

function formatVolumeShort(value: number, unit: string): string {
  const rounded = value >= 1000 ? `${(value / 1000).toFixed(1)}k` : String(Math.round(value));
  return `${rounded} ${unit} volume`;
}
