import React, {useCallback, useMemo, useState} from 'react';
import {ScrollView, TextInput, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Icon} from '../theme/Icon';
import {typeStyle, useTheme} from '../theme/ThemeProvider';
import {withAlpha} from '../theme/colorScheme';
import {AppText} from '../components/m3/AppText';
import {Button, Fab} from '../components/m3/Button';
import {Chip, SegmentedButtons} from '../components/m3/Inputs';
import {TopAppBar} from '../components/m3/NavigationBar';
import {Card, Divider} from '../components/m3/Surface';
import {Dialog, Sheet} from '../components/m3/Sheet';
import {LinearProgress} from '../components/m3/Progress';
import {ExerciseCard} from '../components/workout/ExerciseCard';
import {RestTimerBar} from '../components/workout/RestTimer';
import {ExercisePickerSheet} from '../components/workout/ExercisePicker';
import {useAppStore, useSettings} from '../store/AppStore';
import {useWorkoutActions} from '../store/useWorkoutActions';
import {
  hasUnitOverrideForDate,
  lastKnownPerformance,
  previousPerformance,
  unitForDate,
} from '../store/selectors';
import {useWorkoutClock, useStaleWorkout} from '../hooks/useWorkoutClock';
import {useRestTimer} from '../hooks/useRestTimer';

import {formatDuration, formatLongDate, pluralize} from '../utils/dateUtils';
import {calculateTotalReps, sessionProgress} from '../utils/calculations';
import {ScreenNav} from '../navigation/types';
import {WeightUnit, WorkoutExercise, WorkoutSet} from '../types/workout';



export function WorkoutScreen({
  navigation,
  route,
}: {
  navigation: ScreenNav;
  route: {params?: {sessionId?: string}};
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const {data} = useAppStore();
  const settings = useSettings();
  const workout = useWorkoutActions();
  const rest = useRestTimer();
  // `useRestTimer` returns a fresh object literal every render; the exercises
  // below are memoised on this callback, so keep it on a stable identity.
  const restStart = rest.start;

  const [pickerOpen, setPickerOpen] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [unitOpen, setUnitOpen] = useState(false);

  const session = useMemo(
    () => data.sessions.find(s => s.id === route.params?.sessionId) ?? null,
    [data.sessions, route.params?.sessionId],
  );

  const elapsed = useWorkoutClock(session);
  const stale = useStaleWorkout(session);

  // The unit belongs to the day, not the app, so a session started today shows
  // whichever unit today's override asks for (§12).
  const dayUnit = useMemo(
    () => (session ? unitForDate(data, session.date) : data.settings.preferredUnit),
    [session, data],
  );
  const unitIsOverridden = session ? hasUnitOverrideForDate(data, session.date) : false;
  const loggedInOtherUnit = useMemo(
    () =>
      session
        ? session.exercises.some(row => row.sets.some(set => set.weightUnit !== dayUnit))
        : false,
    [session, dayUnit],
  );

  const chooseUnit = useCallback(
    (unit: WeightUnit) => {
      if (session) {
        workout.setUnitForDate(session.date, unit);
      }
    },
    [session, workout],
  );

  const convertLogged = useCallback(() => {
    if (session) {
      workout.convertSessionUnits(session.id, dayUnit);
      setUnitOpen(false);
    }
  }, [session, workout, dayUnit]);

  const progress = session ? sessionProgress(session) : null;
  const totalReps = useMemo(
    () => (session ? calculateTotalReps(session.exercises.flatMap(e => e.sets)) : 0),
    [session],
  );

  /** Sets from the most recent *completed* session, so "use previous" never
   *  reads from the workout currently in progress. */
  const previousFor = useCallback(
    (exerciseId: string) => {
      if (!session || !exerciseId) {
        return [];
      }
      return previousPerformance(data, exerciseId, session.id)?.sets ?? NO_PREVIOUS;
    },
    [data, session],
  );
  const latest = useMemo(() => lastKnownPerformance(data), [data]);
  const pickerHistory = useCallback(
    (exerciseId: string) => {
      const entry = latest[exerciseId];
      if (!entry) {
        return [];
      }
      return [
        {
          id: '',
          setNumber: 1,
          weight: entry.weight,
          weightUnit: entry.weightUnit,
          reps: entry.reps,
          completed: true,
        },
      ];
    },
    [latest],
  );

  const onStartRest = useCallback(
    (seconds: number, label: string) => {
      if (!settings.autoStartRest) {
        return;
      }
      restStart(seconds, label);
    },
    [settings.autoStartRest, restStart],
  );

  const onFinish = useCallback(() => {
    if (!session) {
      return;
    }
    setFinishOpen(false);
    workout.finishSession(session.id);
    navigation.navigate('Summary', {sessionId: session.id});
  }, [session, workout, navigation]);

  const onDiscard = useCallback(() => {
    if (!session) {
      return;
    }
    setFinishOpen(false);
    workout.discardSession(session.id);
    navigation.goBack();
  }, [session, workout, navigation]);

  if (!session) {
    return (
      <View style={{flex: 1, backgroundColor: theme.colors.surface, justifyContent: 'center', padding: 24}}>
        <AppText variant="titleLarge" color={theme.colors.onSurface} center>
          This workout is no longer available.
        </AppText>
        <View style={{height: 16}} />
        <Button label="Go back" onPress={() => navigation.goBack()} />
      </View>
    );
  }

  const isReadOnly = session.status === 'completed';

  return (
    <View style={{flex: 1, backgroundColor: theme.colors.surface}}>
      <TopAppBar
        title={session.templateName}
        subtitle={formatLongDate(session.date)}
        onBack={navigation.goBack}
        actions={[
          {
            icon: 'notes',
            label: 'Workout notes',
            onPress: () => setNotesOpen(true),
          },
          {
            icon: 'more-vert',
            label: 'Workout options',
            onPress: () => setFinishOpen(true),
          },
        ]}
      />

      <RestTimerBar restSeconds={settings.defaultRestSeconds} />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{paddingBottom: insets.bottom + 120, gap: 10}}>
        <View style={{paddingHorizontal: 16, paddingBottom: 2, gap: 8}}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap'}}>
            <Chip label={formatDuration(elapsed)} icon="timer" />
            {progress ? (
              <Chip
                label={`${progress.completedSets}/${progress.totalSets} sets`}
                icon="check"
                tone="primary"
              />
            ) : null}
            <Chip label={`${totalReps} reps`} icon="repeat" />
            {isReadOnly ? <Chip label="Completed" icon="check-circle-filled" tone="primary" /> : null}
            {!isReadOnly && session ? (
              <Chip
                label={dayUnit === 'kg' ? 'KG' : 'LB'}
                icon="scale"
                tone={unitIsOverridden ? 'primary' : 'neutral'}
                onPress={() => setUnitOpen(true)}
              />
            ) : null}
          </View>
          <LinearProgress
            progress={progress && progress.totalSets > 0 ? progress.completedSets / progress.totalSets : 0}
          />
          {stale ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                padding: 12,
                borderRadius: theme.shape.medium,
                backgroundColor: theme.colors.errorContainer,
              }}>
              <Icon name="warning" size={18} color={theme.colors.onErrorContainer} />
              <AppText variant="bodySmall" color={theme.colors.onErrorContainer} style={{flex: 1}}>
                No sets logged for over three hours. Edit the start time in workout
                options if this session was interrupted.
              </AppText>
            </View>
          ) : null}
          {session.muscleSummary.length > 0 ? (
            <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
              {session.muscleSummary.join(' · ')}
            </AppText>
          ) : null}
        </View>

        {session.exercises.map((exercise, index) => (
          <WorkoutExerciseRow
            key={exercise.id}
            actions={workout}
            sessionId={session.id}
            exercise={exercise}
            index={index}
            previousSets={previousFor(exercise.exerciseId)}
            vibrateOnSet={settings.vibrateEnabled}
            readOnly={isReadOnly}
            onRestStarted={onStartRest}
            isFirst={index === 0}
            isLast={index === session.exercises.length - 1}
          />
        ))}

        {session.exercises.length === 0 ? (
          <View style={{paddingHorizontal: 16}}>
            <Card>
              <View style={{gap: 10, alignItems: 'flex-start'}}>
                <AppText variant="titleMedium" color={theme.colors.onSurface}>
                  Empty workout
                </AppText>
                <AppText variant="bodyMedium" color={theme.colors.onSurfaceVariant}>
                  Add the exercises you plan to train. Last time's numbers are
                  pre-filled so you can simply repeat them.
                </AppText>
                <Button
                  label="Add exercise"
                  icon="add"
                  onPress={() => setPickerOpen(true)}
                />
              </View>
            </Card>
          </View>
        ) : null}

        {session.notes ? (
          <View style={{paddingHorizontal: 16}}>
            <Card>
              <View style={{gap: 6}}>
                <AppText variant="labelMedium" color={theme.colors.onSurfaceVariant}>
                  Workout note
                </AppText>
                <AppText variant="bodyMedium" color={theme.colors.onSurface}>
                  {session.notes}
                </AppText>
              </View>
            </Card>
          </View>
        ) : null}
      </ScrollView>

      <View
        style={{
          position: 'absolute',
          right: 16,
          bottom: insets.bottom + 16,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        }}>
        <Fab
          icon="add"
          label="Exercise"
          accessibilityLabel="Add exercise"
          onPress={() => setPickerOpen(true)}
          disabled={isReadOnly}
        />
        {!isReadOnly ? (
          <Fab
            icon="check"
            label="Finish"
            accessibilityLabel="Finish workout"
            emphasis
            onPress={() => setFinishOpen(true)}
            disabled={progress?.totalSets === 0}
          />
        ) : null}
      </View>

      <Dialog
        visible={unitOpen}
        onDismiss={() => setUnitOpen(false)}
        title="Units for this day"
        subtitle={
          loggedInOtherUnit
            ? 'Sets already logged keep their own unit. New sets use the unit picked here.'
            : 'Every set you log today starts in this unit.'
        }
        confirmLabel={loggedInOtherUnit ? `Convert session to ${dayUnit.toUpperCase()}` : 'Done'}
        onConfirm={loggedInOtherUnit ? convertLogged : () => setUnitOpen(false)}>
        <View style={{gap: 14}}>
          <SegmentedButtons
            dense
            value={dayUnit}
            onChange={chooseUnit}
            options={[
              {value: 'kg', label: 'KG', icon: 'scale'},
              {value: 'lb', label: 'LB', icon: 'scale'},
            ]}
          />
          {loggedInOtherUnit ? (
            <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
              Converting rewrites today's logged weights. Nothing is converted until
              you press the button below.
            </AppText>
          ) : null}
          {unitIsOverridden ? (
            <Button
              label="Use app default"
              variant="text"
              onPress={() => {
                if (session) {
                  workout.clearUnitForDate(session.date);
                }
                setUnitOpen(false);
              }}
            />
          ) : null}
        </View>
      </Dialog>


      <ExercisePickerSheet
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPick={exercise => {
          workout.addExerciseToSession(session.id, exercise);
          setPickerOpen(false);
        }}
        historyFor={pickerHistory}
      />


      {true ? <Dialog
        visible={finishOpen}
        onDismiss={() => setFinishOpen(false)}
        title={isReadOnly ? 'Workout options' : 'Finish workout?'}
        subtitle={
          isReadOnly
            ? 'This session is already complete.'
            : progress
            ? `${progress.completedSets} of ${progress.totalSets} ${pluralize(
                progress.totalSets,
                'set',
              )} completed · ${formatDuration(elapsed)}`
            : undefined
        }
        confirmLabel={isReadOnly ? 'View summary' : 'Finish'}
        confirmDestructive={!isReadOnly}
        onConfirm={
          isReadOnly
            ? () => {
                setFinishOpen(false);
                navigation.navigate('Summary', {sessionId: session.id});
              }
            : onFinish
        }>
        {!isReadOnly ? (
          <View style={{flexDirection: 'row', gap: 10}}>
            <Button
              label="Discard"
              icon="delete"
              variant="text"
              labelStyle={{color: theme.colors.error}}
              onPress={onDiscard}
              style={{flex: 1}}
            />
            <Button
              label="Keep training"
              icon="play"
              variant="tonal"
              onPress={() => setFinishOpen(false)}
              style={{flex: 1}}
            />
          </View>
        ) : null}
      </Dialog> : null}


      {true ? <Sheet
        visible={notesOpen}
        onDismiss={() => setNotesOpen(false)}
        title="Workout note"
        position="center">
        <WorkoutNoteEditor
          value={session.notes ?? ''}
          onChange={notes => workout.setSessionNotes(session.id, notes)}
        />
        <Divider />
        <Button
          label="Done"
          onPress={() => setNotesOpen(false)}
          style={{marginTop: 16}}
        />
      </Sheet> : null}

    </View>
  );
}

function WorkoutNoteEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const theme = useTheme();
  const [text, setText] = useState(value);
  return (
    <View style={{gap: 8}}>
      <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
        How did it feel? Anything to remember next time?
      </AppText>
      <View
        style={{
          borderRadius: theme.shape.medium,
          borderWidth: 1,
          borderColor: theme.colors.outline,
          padding: 12,
          minHeight: 110,
        }}>
        <TextInput
          value={text}
          onChangeText={next => {
            setText(next);
            onChange(next);
          }}
          multiline
          placeholder="How did it feel? Anything to remember next time?"
          placeholderTextColor={withAlpha(theme.colors.onSurfaceVariant, 0.6)}
          selectionColor={theme.colors.primary}
          underlineColorAndroid="transparent"
          accessibilityLabel="Workout note"
          style={[
            typeStyle(theme, 'bodyMedium'),
            {
              color: theme.colors.onSurface,
              minHeight: 84,
              paddingVertical: 0,
              textAlignVertical: 'top',
            },
          ]}
        />
      </View>
    </View>
  );
}

const CARD_MARGIN = {marginHorizontal: 16} as const;
const NO_PREVIOUS: WorkoutSet[] = [];

/**
 * One exercise card plus its store bindings.
 *
 * The header clock ticks every second, which re-renders `WorkoutScreen`. Without
 * this boundary every one of the session's set rows would reconcile on each tick;
 * with it, a tick only redraws the header chips. The callbacks are memoised per
 * exercise so `React.memo` actually has something stable to compare.
 */
const WorkoutExerciseRow = React.memo(function WorkoutExerciseRow({
  actions,
  sessionId,
  exercise,
  index,
  previousSets,
  vibrateOnSet,
  readOnly,
  onRestStarted,
  isFirst,
  isLast,
}: {
  actions: ReturnType<typeof useWorkoutActions>;
  sessionId: string;
  exercise: WorkoutExercise;
  index: number;
  previousSets: WorkoutSet[];
  vibrateOnSet: boolean;
  readOnly: boolean;
  onRestStarted: (seconds: number, label: string) => void;
  isFirst: boolean;
  isLast: boolean;
}) {
  // The store matches rows by `WorkoutExercise.id`, *not* by the catalog
  // `exerciseId`; passing the latter silently no-ops every row edit.
  const rowId = exercise.id;
  const onPatch = useCallback(
    (patch: Partial<Omit<WorkoutExercise, 'id'>>) =>
      actions.updateSessionExercise(sessionId, rowId, patch),
    [actions, sessionId, rowId],
  );
  const onPatchSet = useCallback(
    (setId: string, patch: Partial<WorkoutSet>) =>
      actions.updateSet(sessionId, rowId, setId, patch),
    [actions, sessionId, rowId],
  );
  const onAddSet = useCallback(
    () => actions.addSet(sessionId, rowId),
    [actions, sessionId, rowId],
  );
  const onRemoveSet = useCallback(
    (setId: string) => actions.removeSet(sessionId, rowId, setId),
    [actions, sessionId, rowId],
  );
  const onRemove = useCallback(
    () => actions.removeSessionExercise(sessionId, rowId),
    [actions, sessionId, rowId],
  );
  const onMove = useCallback(
    (direction: -1 | 1) => actions.moveSessionExercise(sessionId, rowId, direction),
    [actions, sessionId, rowId],
  );

  return (
    <ExerciseCard
      exercise={exercise}
      index={index}
      previousSets={previousSets}
      vibrateOnSet={vibrateOnSet}
      readOnly={readOnly}
      onPatch={onPatch}
      onPatchSet={onPatchSet}
      onAddSet={onAddSet}
      onRemoveSet={onRemoveSet}
      onInsertSetAfter={onAddSet}
      onMove={onMove}
      isFirst={isFirst}
      isLast={isLast}
      onRemove={onRemove}
      onRestStarted={onRestStarted}
      style={CARD_MARGIN}
      />
  );
});
