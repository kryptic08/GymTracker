import React, {useMemo, useState} from 'react';
import {ScrollView, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {useTheme} from '../theme/ThemeProvider';
import {AppText} from '../components/m3/AppText';
import {Button, ButtonRow, IconButton} from '../components/m3/Button';
import {Chip, NumberStepper, TextField} from '../components/m3/Inputs';
import {TopAppBar} from '../components/m3/NavigationBar';
import {Card, Divider} from '../components/m3/Surface';
import {Dialog, ListRow, Sheet} from '../components/m3/Sheet';
import {useSnackbar} from '../components/m3/Snackbar';
import {useAppStore} from '../store/AppStore';
import {Exercise, WeightUnit} from '../types/workout';
import {MUSCLE_SUGGESTIONS} from '../data/muscles';
import {createId} from '../utils/id';
import {formatRestTime, formatShortDate, pluralize} from '../utils/dateUtils';
import {formatWeight, otherUnit, unitLabel} from '../utils/weightUtils';
import {estimateOneRepMax} from '../utils/calculations';
import {exerciseHistory} from '../store/selectors';
import {ScreenNav} from '../navigation/types';

const MUSCLE_FILTERS = [
  'All',
  'Chest',
  'Back',
  'Shoulders',
  'Arms',
  'Legs',
  'Core',
  'Cardio',
  'Full body',
];

export function LibraryScreen({
  navigation,
  route,
}: {
  navigation: ScreenNav;
  route: {params?: {highlightExerciseId?: string}};
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const {data, actions} = useAppStore();
  const snackbar = useSnackbar();

  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [detail, setDetail] = useState<Exercise | null>(null);
  const [editing, setEditing] = useState<Exercise | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Exercise | null>(null);

  const highlight = route.params?.highlightExerciseId;

  const groups = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const list = data.exercises.filter(e => {
      const matchesFilter = filter === 'All' || (e.muscleGroup ?? '') === filter;
      const matchesQuery =
        !trimmed ||
        e.name.toLowerCase().includes(trimmed) ||
        (e.muscleGroup ?? '').toLowerCase().includes(trimmed);
      return matchesFilter && matchesQuery;
    });
    const map = new Map<string, Exercise[]>();
    for (const exercise of list) {
      const key = exercise.muscleGroup ?? 'Ungrouped';
      const bucket = map.get(key) ?? [];
      bucket.push(exercise);
      map.set(key, bucket);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [data.exercises, filter, query]);

  const onCreate = () => {
    const now = new Date().toISOString();
    const exercise: Exercise = {
      id: createId('ex'),
      name: 'New exercise',
      muscleGroup: filter === 'All' ? undefined : filter,
      defaultSets: data.settings.defaultSets,
      defaultRestSeconds: data.settings.defaultRestSeconds,
      defaultWeightUnit: data.settings.preferredUnit,
      createdAt: now,
      updatedAt: now,
    };
    actions.upsertExercise(exercise);
    setEditing(exercise);
  };

  return (
    <View style={{flex: 1, backgroundColor: theme.colors.surface}}>
      <TopAppBar
        title="Exercises"
        large
        actions={[
          {icon: 'backup', label: 'Templates', onPress: () => navigation.navigate('Templates')},
        ]}
      />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{paddingBottom: insets.bottom + 96}}>
        <View style={{paddingHorizontal: 16, gap: 10, paddingBottom: 8}}>
          <TextField
            leadingIcon="search"
            placeholder="Search exercises"
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            accessibilityLabel="Search exercise library"
          />
          <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
            {MUSCLE_FILTERS.map(name => (
              <Chip
                key={name}
                label={name}
                selected={filter === name}
                onPress={() => setFilter(name)}
              />
            ))}
          </View>
        </View>

        {groups.length === 0 ? (
          <View style={{paddingHorizontal: 16}}>
            <Card>
              <View style={{alignItems: 'center', gap: 10, paddingVertical: 16}}>
                <AppText variant="bodyLarge" color={theme.colors.onSurface}>
                  Nothing here yet
                </AppText>
                <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant} center>
                  Exercises you train can be added to templates and reused in any
                  session.
                </AppText>
                <Button label="Add exercise" icon="add" onPress={onCreate} />
              </View>
            </Card>
          </View>
        ) : null}

        {groups.map(([group, exercises]) => (
          <View key={group} style={{marginTop: 12}}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 20,
                paddingBottom: 6,
              }}>
              <AppText variant="titleSmall" color={theme.colors.primary}>
                {group}
              </AppText>
              <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant}>
                {exercises.length}
              </AppText>
            </View>
            <Card style={{marginHorizontal: 16}}>
              {exercises.map((exercise, index) => (
                <View key={exercise.id}>
                  {index > 0 ? <Divider inset={16} /> : null}
                  <ListRow
                    title={exercise.name}
                    subtitle={`${exercise.defaultSets} ${pluralize(
                      exercise.defaultSets,
                      'set',
                    )} · ${formatRestTime(exercise.defaultRestSeconds)} rest${
                      exercise.defaultWeight
                        ? ` · ${formatWeight(exercise.defaultWeight, exercise.defaultWeightUnit ?? 'kg')}`
                        : ''
                    }`}
                    onPress={() => setDetail(exercise)}
                    accessibilityHint={exercise.id === highlight ? 'Last trained' : undefined}
                    trailing={
                      <IconButton
                        icon="edit"
                        size={18}
                        accessibilityLabel={`Edit ${exercise.name}`}
                        onPress={() => setEditing(exercise)}
                      />
                    }
                  />
                </View>
              ))}
            </Card>
          </View>
        ))}
      </ScrollView>

      <ExerciseDetailSheet
        exercise={detail}
        onClose={() => setDetail(null)}
        onEdit={exercise => {
          setDetail(null);
          setEditing(exercise);
        }}
        onStart={
          detail
            ? () => {
                navigation.navigate('ExerciseDetail', {exerciseId: detail.id});
                setDetail(null);
              }
            : undefined
        }
      />

      <ExerciseEditor
        exercise={editing}
        onClose={() => setEditing(null)}
        onSave={exercise => {
          actions.upsertExercise(exercise);
          setEditing(null);
          snackbar.show({message: `${exercise.name} saved`});
        }}
        onDelete={exercise => {
          setEditing(null);
          setDeleteTarget(exercise);
        }}
      />

      <Dialog
        visible={Boolean(deleteTarget)}
        onDismiss={() => setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.name ?? 'exercise'}?`}
        subtitle="Workouts you already logged keep their data. Only the library entry is removed."
        confirmLabel="Delete"
        confirmDestructive
        onConfirm={() => {
          if (deleteTarget) {
            actions.removeExercise(deleteTarget.id);
            snackbar.show({message: `${deleteTarget.name} deleted`});
          }
          setDeleteTarget(null);
        }}
      />
    </View>
  );
}

function ExerciseDetailSheet({
  exercise,
  onClose,
  onEdit,
  onStart,
}: {
  exercise: Exercise | null;
  onClose: () => void;
  onEdit: (exercise: Exercise) => void;
  onStart?: () => void;
}) {
  const theme = useTheme();
  const {data} = useAppStore();

  const history = useMemo(
    () => (exercise ? exerciseHistory(data, exercise.id) : []),
    [data, exercise],
  );

  const best = useMemo(() => {
    let heaviest = 0;
    let top1RM = 0;
    let bestDate = '';
    for (const entry of history) {
      for (const set of entry.sets) {
        const oneRm = estimateOneRepMax(set.weight, set.reps);
        if (set.weight > heaviest) {
          heaviest = set.weight;
          bestDate = entry.date;
        }
        top1RM = Math.max(top1RM, oneRm);
      }
    }
    return {heaviest, top1RM, bestDate};
  }, [history]);

  if (!exercise) {
    return null;
  }

  return (
    <Sheet
      visible={Boolean(exercise)}
      onDismiss={onClose}
      title={exercise.name}
      subtitle={exercise.muscleGroup}
      position="bottom">
      <View style={{gap: 14}}>
        <View style={{flexDirection: 'row', gap: 10}}>
          <Button label="Edit" icon="edit" variant="tonal" onPress={() => onEdit(exercise)} style={{flex: 1}} />
          {onStart ? (
            <Button label="History" icon="history" onPress={onStart} style={{flex: 1}} />
          ) : null}
        </View>

        {history.length === 0 ? (
          <AppText variant="bodyMedium" color={theme.colors.onSurfaceVariant}>
            You have not logged this exercise yet.
          </AppText>
        ) : (
          <>
            <View
              style={{
                flexDirection: 'row',
                gap: 10,
                padding: 14,
                borderRadius: theme.shape.medium,
                backgroundColor: theme.colors.surfaceContainerHighest,
              }}>
              <View style={{flex: 1, gap: 2}}>
                <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant}>
                  Heaviest
                </AppText>
                <AppText variant="titleMedium" color={theme.colors.onSurface}>
                  {formatWeight(best.heaviest, exercise.defaultWeightUnit ?? 'kg')}
                </AppText>
                {best.bestDate ? (
                  <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
                    {formatShortDate(best.bestDate)}
                  </AppText>
                ) : null}
              </View>
              <View style={{flex: 1, gap: 2}}>
                <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant}>
                  Best est. 1RM
                </AppText>
                <AppText variant="titleMedium" color={theme.colors.onSurface}>
                  {Math.round(best.top1RM)} kg
                </AppText>
                <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
                  Epley estimate
                </AppText>
              </View>
            </View>

            <View style={{gap: 4}}>
              <AppText variant="labelLarge" color={theme.colors.onSurfaceVariant}>
                Last {Math.min(5, history.length)} sessions
              </AppText>
              {history.slice(0, 5).map(entry => (
                <View
                  key={`${entry.sessionId}`}
                  style={{flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6}}>
                  <AppText
                    variant="bodyMedium"
                    color={theme.colors.onSurfaceVariant}
                    style={{width: 90}}>
                    {formatShortDate(entry.date)}
                  </AppText>
                  <AppText variant="bodyLarge" color={theme.colors.onSurface} style={{flex: 1}}>
                    {entry.sets
                      .map(s => `${formatWeight(s.weight, s.weightUnit)}×${s.reps}`)
                      .join('  ')}
                  </AppText>
                </View>
              ))}
            </View>
          </>
        )}

        {exercise.notes ? (
          <View style={{gap: 4}}>
            <AppText variant="labelLarge" color={theme.colors.onSurfaceVariant}>
              Cues
            </AppText>
            <AppText variant="bodyMedium" color={theme.colors.onSurface}>
              {exercise.notes}
            </AppText>
          </View>
        ) : null}
      </View>
    </Sheet>
  );
}

function ExerciseEditor({
  exercise,
  onClose,
  onSave,
  onDelete,
}: {
  exercise: Exercise | null;
  onClose: () => void;
  onSave: (exercise: Exercise) => void;
  onDelete: (exercise: Exercise) => void;
}) {
  const theme = useTheme();
  const {data} = useAppStore();
  const [draft, setDraft] = useState<Exercise | null>(exercise);

  React.useEffect(() => setDraft(exercise), [exercise]);

  if (!draft) {
    return null;
  }

  const patch = (next: Partial<Exercise>) =>
    setDraft(current => (current ? {...current, ...next} : current));

  return (
    <Sheet
      visible={Boolean(exercise)}
      onDismiss={onClose}
      title="Edit exercise"
      position="bottom"
      scrollable>
      <View style={{gap: 14}}>
        <TextField
          label="Name"
          value={draft.name}
          onChangeText={name => patch({name})}
        />
        <TextField
          label="Muscle group"
          value={draft.muscleGroup ?? ''}
          onChangeText={muscleGroup => patch({muscleGroup})}
          placeholder="e.g. Chest"
        />
        <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
          {MUSCLE_SUGGESTIONS.map(muscle => (
            <Chip
              key={muscle}
              label={muscle}
              selected={draft.muscleGroup === muscle}
              onPress={() => patch({muscleGroup: muscle})}
            />
          ))}
        </View>
        <View style={{flexDirection: 'row', gap: 12}}>
          <NumberStepper
            label="SETS"
            value={draft.defaultSets}
            min={1}
            max={12}
            onChange={defaultSets => patch({defaultSets})}
            width={120}
          />
          <NumberStepper
            label="REST"
            value={draft.defaultRestSeconds}
            step={15}
            min={0}
            max={600}
            suffix="s"
            onChange={defaultRestSeconds => patch({defaultRestSeconds})}
            width={120}
          />
        </View>
        <View style={{flexDirection: 'row', gap: 12, alignItems: 'flex-end'}}>
          <TextField
            label="Default load"
            keyboardType="decimal-pad"
            value={draft.defaultWeight != null ? String(draft.defaultWeight) : ''}
            onChangeText={text =>
              patch({defaultWeight: text.trim() === '' ? undefined : Number(text)})
            }
            style={{flex: 1}}
          />
          <Button
            label={unitLabel(draft.defaultWeightUnit ?? data.settings.preferredUnit).toUpperCase()}
            variant="tonal"
            onPress={() =>
              patch({
                defaultWeightUnit: otherUnit(
                  draft.defaultWeightUnit ?? data.settings.preferredUnit,
                ) as WeightUnit,
              })
            }
          />
        </View>
        <TextField
          label="Cues / technique notes"
          value={draft.notes ?? ''}
          onChangeText={notes => patch({notes})}
          multiline
          style={{minHeight: 80}}
        />

        <ButtonRow>
          <Button
            label="Delete"
            icon="delete"
            variant="text"
            labelStyle={{color: theme.colors.error}}
            onPress={() => onDelete(draft)}
            style={{flex: 1}}
          />
          <Button
            label="Save"
            icon="save"
            onPress={() => onSave({...draft, updatedAt: new Date().toISOString()})}
            style={{flex: 1}}
          />
        </ButtonRow>
      </View>
    </Sheet>
  );
}
