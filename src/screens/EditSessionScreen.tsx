import React, {useMemo, useState} from 'react';
import {ScrollView, TextInput, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {typeStyle, useTheme} from '../theme/ThemeProvider';
import {withAlpha} from '../theme/colorScheme';
import {AppText} from '../components/m3/AppText';
import {Button, ButtonRow, IconButton} from '../components/m3/Button';
import {Chip} from '../components/m3/Inputs';
import {TopAppBar} from '../components/m3/NavigationBar';
import {Card, Divider} from '../components/m3/Surface';
import {Dialog} from '../components/m3/Sheet';
import {useSnackbar} from '../components/m3/Snackbar';
import {LinearProgress} from '../components/m3/Progress';
import {useAppStore} from '../store/AppStore';
import {useWorkoutActions} from '../store/useWorkoutActions';
import {WorkoutSet} from '../types/workout';
import {formatLongDate, formatRestTime, pluralize} from '../utils/dateUtils';
import {formatWeight, isCompletedSet} from '../utils/weightUtils';
import {sessionProgress} from '../utils/calculations';
import {ScreenNav} from '../navigation/types';

/**
 * Post-hoc correction of a finished workout. Logged history is often wrong in the
 * small ways — a rep count, a missed tick — so this deliberately allows both
 * editing values and toggling completion without any recalculation of PRs.
 */
export function EditSessionScreen({
  navigation,
  route,
}: {
  navigation: ScreenNav;
  route: {params?: {sessionId?: string}};
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const {data} = useAppStore();
  const workout = useWorkoutActions();
  const snackbar = useSnackbar();
  const [deleteTarget, setDeleteTarget] = useState<{id: string; name: string} | null>(null);
  const [notes, setNotes] = useState<string | null>(null);

  const session = useMemo(
    () => data.sessions.find(s => s.id === route.params?.sessionId) ?? null,
    [data.sessions, route.params?.sessionId],
  );

  if (!session) {
    return (
      <View style={{flex: 1, backgroundColor: theme.colors.surface, justifyContent: 'center', padding: 24}}>
        <AppText variant="titleLarge" color={theme.colors.onSurface} center>
          Session not found
        </AppText>
      </View>
    );
  }

  const progress = sessionProgress(session);

  return (
    <View style={{flex: 1, backgroundColor: theme.colors.surface}}>
      <TopAppBar
        title="Edit workout"
        subtitle={`${session.templateName} · ${formatLongDate(session.date)}`}
        onBack={navigation.goBack}
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{paddingBottom: insets.bottom + 32, padding: 16, gap: 12}}>
        <Card>
          <View style={{gap: 8}}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
              <AppText variant="bodyLarge" color={theme.colors.onSurface} style={{flex: 1}}>
                {progress.completedSets} of {progress.totalSets}{' '}
                {pluralize(progress.totalSets, 'set')} complete
              </AppText>
              <Chip
                label={session.status === 'completed' ? 'Completed' : 'In progress'}
                icon={session.status === 'completed' ? 'check-circle' : 'play'}
                tone="primary"
              />
            </View>
            <LinearProgress
              progress={progress.totalSets > 0 ? progress.completedSets / progress.totalSets : 0}
            />
          </View>
        </Card>

        {session.exercises.map(exercise => (
          <Card key={exercise.id}>
            <View style={{gap: 10}}>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
                <AppText
                  variant="titleMedium"
                  color={theme.colors.onSurface}
                  numberOfLines={1}
                  style={{flex: 1}}>
                  {exercise.name}
                </AppText>
                <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant}>
                  {formatRestTime(exercise.restSeconds)}
                </AppText>
                <IconButton
                  icon="delete"
                  size={18}
                  accessibilityLabel={`Remove ${exercise.name}`}
                  onPress={() => setDeleteTarget({id: exercise.id, name: exercise.name})}
                />
              </View>
              <Divider />
              {exercise.sets.map((set, index) => (
                <EditableSetRow
                  key={set.id}
                  set={set}
                  index={index}
                  onChange={patch => workout.updateSet(session.id, exercise.id, set.id, patch)}
                />
              ))}
              <Button
                label="Add set"
                icon="add"
                size="sm"
                variant="text"
                onPress={() => workout.addSet(session.id, exercise.id)}
              />
            </View>
          </Card>
        ))}

        <Card>
          <View style={{gap: 8}}>
            <AppText variant="labelMedium" color={theme.colors.onSurfaceVariant}>
              Workout note
            </AppText>
            <TextInput
              value={notes ?? session.notes ?? ''}
              onChangeText={setNotes}
              onBlur={() => {
                if (notes != null && notes !== session.notes) {
                  workout.setSessionNotes(session.id, notes);
                }
              }}
              placeholder="How did it feel?"
              placeholderTextColor={withAlpha(theme.colors.onSurfaceVariant, 0.6)}
              selectionColor={theme.colors.primary}
              underlineColorAndroid="transparent"
              multiline
              accessibilityLabel="Workout note"
              style={[
                typeStyle(theme, 'bodyMedium'),
                {
                  color: theme.colors.onSurface,
                  minHeight: 80,
                  paddingVertical: 0,
                  textAlignVertical: 'top',
                },
              ]}
            />
          </View>
        </Card>

        <ButtonRow>
          <Button
            label="View summary"
            icon="bar-chart"
            variant="tonal"
            onPress={() => navigation.navigate('Summary', {sessionId: session.id})}
            style={{flex: 1}}
          />
          <Button
            label="Save & close"
            icon="save"
            onPress={() => {
              if (notes != null && notes !== session.notes) {
                workout.setSessionNotes(session.id, notes);
              }
              snackbar.show({message: 'Changes saved'});
              navigation.goBack();
            }}
            style={{flex: 1}}
          />
        </ButtonRow>
      </ScrollView>

      <Dialog
        visible={Boolean(deleteTarget)}
        onDismiss={() => setDeleteTarget(null)}
        title={`Remove ${deleteTarget?.name ?? 'exercise'}?`}
        subtitle="Its sets are removed from this workout only."
        confirmLabel="Remove"
        confirmDestructive
        onConfirm={() => {
          if (deleteTarget) {
            workout.removeSessionExercise(session.id, deleteTarget.id);
            snackbar.show({message: `${deleteTarget.name} removed`});
          }
          setDeleteTarget(null);
        }}
      />
    </View>
  );
}

function EditableSetRow({
  set,
  index,
  onChange,
}: {
  set: WorkoutSet;
  index: number;
  onChange: (patch: Partial<WorkoutSet>) => void;
}) {
  const theme = useTheme();
  const [weight, setWeight] = useState(set.weight === 0 ? '' : String(set.weight));
  const [reps, setReps] = useState(set.reps === 0 ? '' : String(set.reps));

  const commit = () => {
    const nextWeight = weight.trim() === '' ? 0 : Number(weight);
    const nextReps = reps.trim() === '' ? 0 : Math.round(Number(reps));
    if (!Number.isFinite(nextWeight) || !Number.isFinite(nextReps)) {
      setWeight(set.weight === 0 ? '' : String(set.weight));
      setReps(set.reps === 0 ? '' : String(set.reps));
      return;
    }
    if (nextWeight !== set.weight || nextReps !== set.reps) {
      onChange({weight: nextWeight, reps: nextReps});
    }
  };

  return (
    <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
      <AppText
        variant="labelLarge"
        color={theme.colors.onSurfaceVariant}
        style={{width: 24}}>
        {index + 1}
      </AppText>
      <TextInput
        value={weight}
        onChangeText={setWeight}
        onBlur={commit}
        onSubmitEditing={commit}
        keyboardType="decimal-pad"
        returnKeyType="next"
        accessibilityLabel={`Set ${index + 1} weight`}
        style={[
          typeStyle(theme, 'bodyLarge'),
          {
            flex: 1,
            color: theme.colors.onSurface,
            borderWidth: 1,
            borderColor: theme.colors.outlineVariant,
            borderRadius: theme.shape.small,
            paddingHorizontal: 10,
            paddingVertical: 8,
          },
        ]}
      />
      <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant}>
        {set.weightUnit}
      </AppText>
      <TextInput
        value={reps}
        onChangeText={setReps}
        onBlur={commit}
        onSubmitEditing={commit}
        keyboardType="number-pad"
        returnKeyType="done"
        accessibilityLabel={`Set ${index + 1} reps`}
        style={[
          typeStyle(theme, 'bodyLarge'),
          {
            width: 62,
            color: theme.colors.onSurface,
            borderWidth: 1,
            borderColor: theme.colors.outlineVariant,
            borderRadius: theme.shape.small,
            paddingHorizontal: 10,
            paddingVertical: 8,
          },
        ]}
      />
      <Chip
        label={isCompletedSet(set) ? formatWeight(set.weight, set.weightUnit) : 'Missed'}
        selected={isCompletedSet(set)}
        icon={isCompletedSet(set) ? 'check' : 'close'}
        onPress={() => onChange({completed: !set.completed})}
      />
    </View>
  );
}
