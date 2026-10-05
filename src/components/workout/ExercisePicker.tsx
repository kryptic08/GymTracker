import React, {useMemo, useState} from 'react';
import {View} from 'react-native';

import {useTheme} from '../../theme/ThemeProvider';
import {Exercise, WorkoutSet} from '../../types/workout';
import {useAppStore} from '../../store/AppStore';
import {createId} from '../../utils/id';
import {formatWeight, unitLabel} from '../../utils/weightUtils';
import {AppText} from '../m3/AppText';
import {Chip, TextField} from '../m3/Inputs';
import {Divider, PressableSurface} from '../m3/Surface';
import {Sheet} from '../m3/Sheet';


/**
 * Add-exercise flow. The library is the user's own, so the sheet is one long
 * searchable list plus a "create new" path — no separate management UI needed
 * mid-workout.
 */
export function ExercisePickerSheet({
  visible,
  onClose,
  onPick,
  historyFor,
}: {
  visible: boolean;
  onClose: () => void;
  onPick: (exercise: Exercise) => void;
  /** Most recent completed sets for an exercise, used for the "last time" hint. */
  historyFor: (exerciseId: string) => WorkoutSet[];
}) {
  const theme = useTheme();
  const {data, actions} = useAppStore();
  const [query, setQuery] = useState('');
  const [newName, setNewName] = useState('');

  const results = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const list = trimmed
      ? data.exercises.filter(
          e =>
            e.name.toLowerCase().includes(trimmed) ||
            (e.muscleGroup ?? '').toLowerCase().includes(trimmed),
        )
      : data.exercises;
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [data.exercises, query]);

  return (
    <Sheet visible={visible} onDismiss={onClose} title="Add exercise" position="bottom">
      <View style={{gap: 14}}>
        <TextField
          leadingIcon="search"
          placeholder="Search your library"
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          accessibilityLabel="Search exercises"
        />

        {results.length === 0 ? (
          <View style={{paddingVertical: 8, gap: 12}}>
            <AppText variant="bodyMedium" color={theme.colors.onSurfaceVariant} center>
              {query.trim()
                ? `Nothing in your library matches “${query.trim()}”.`
                : 'Your exercise library is empty.'}
            </AppText>
          </View>
        ) : (
          <View>
            {results.map((exercise, index) => {
              const last = historyFor(exercise.id)[0];
              return (
                <View key={exercise.id}>
                  {index > 0 ? <Divider /> : null}
                  <PressableSurface
                    onPress={() => onPick(exercise)}
                    backgroundColor="transparent"
                    borderless
                    accessibilityRole="button"
                    accessibilityLabel={`Add ${exercise.name}`}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                      minHeight: 60,
                      paddingVertical: 10,
                    }}>
                    <View style={{flex: 1, gap: 3}}>
                      <AppText variant="bodyLarge" color={theme.colors.onSurface} numberOfLines={1}>
                        {exercise.name}
                      </AppText>
                      <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
                        {exercise.muscleGroup ? (
                          <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
                            {exercise.muscleGroup}
                          </AppText>
                        ) : null}
                        {last ? (
                          <AppText variant="labelSmall" color={theme.colors.primary}>
                            last {formatWeight(last.weight, last.weightUnit)} × {last.reps}
                          </AppText>
                        ) : null}
                      </View>
                    </View>
                    <AppText variant="labelMedium" color={theme.colors.onSurfaceVariant}>
                      {exercise.defaultSets}×
                      {unitLabel(exercise.defaultWeightUnit ?? 'kg')}
                    </AppText>
                  </PressableSurface>
                </View>
              );
            })}
          </View>
        )}

        <Divider />

        <View style={{gap: 10}}>
          <AppText variant="labelLarge" color={theme.colors.onSurfaceVariant}>
            Or create it now
          </AppText>
          <View style={{flexDirection: 'row', gap: 10, alignItems: 'flex-end'}}>
            <TextField
              label="New exercise"
              value={newName}
              onChangeText={setNewName}
              placeholder="e.g. Incline dumbbell press"
              style={{flex: 1}}
            />
          </View>
          <Chip
            label={newName.trim() ? `Create “${newName.trim()}”` : 'Create exercise'}
            icon="add"
            selected={Boolean(newName.trim())}
            onPress={newName.trim() ? () => onCreate() : undefined}
          />
        </View>
      </View>
    </Sheet>
  );

  function onCreate() {
    const name = newName.trim();
    if (!name) {
      return;
    }
    const now = new Date().toISOString();
    const exercise: Exercise = {
      id: createId('ex'),
      name,
      defaultSets: data.settings.defaultSets,
      defaultRestSeconds: data.settings.defaultRestSeconds,
      defaultWeightUnit: data.settings.preferredUnit,
      createdAt: now,
      updatedAt: now,
    };
    // Saved to the library as well as used now, so it can be reused and edited.
    actions.upsertExercise(exercise);
    onPick(exercise);
    setNewName('');
  }
}
