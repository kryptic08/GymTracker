import React, {useCallback, useMemo, useState} from 'react';
import {View} from 'react-native';

import {useTheme} from '../../theme/ThemeProvider';
import {withAlpha} from '../../theme/colorScheme';
import {WeightUnit, WorkoutExercise} from '../../types/workout';
import {MUSCLE_SUGGESTIONS} from '../../data/muscles';
import {convert} from '../../utils/weightUtils';
import {AppText} from '../m3/AppText';
import {Button} from '../m3/Button';
import {Chip, NumberStepper, SegmentedButtons, TextField} from '../m3/Inputs';
import {Divider} from '../m3/Surface';
import {Sheet} from '../m3/Sheet';

/**
 * Muscles offered as one-tap chips. Anything else can still be typed, so this is
 * a shortcut rather than a closed list.
 */


const REST_PRESETS = [60, 90, 120, 180, 240];

export type ExerciseEditorSheetProps = {
  visible: boolean;
  onDismiss: () => void;
  exercise: WorkoutExercise;
  /** Persists a change to the exercise. */
  onPatch: (patch: Partial<Omit<WorkoutExercise, 'id'>>) => void;
  /** Rewrites every logged set into `unit`. Only called when the user asks. */
  onConvertSets: (unit: WeightUnit) => void;
  readOnly?: boolean;
};

/**
 * Full editor for a single exercise on the workout page.
 *
 * Everything that shapes the session lives here — name, muscle, rest, target
 * reps and the unit the exercise is logged in — because hunting for one field in
 * a long list of rows is what made the old inline controls unusable.
 */
export function ExerciseEditorSheet({
  visible,
  onDismiss,
  exercise,
  onPatch,
  onConvertSets,
  readOnly = false,
}: ExerciseEditorSheetProps) {
  const theme = useTheme();
  const [restDraft, setRestDraft] = useState(exercise.restSeconds);

  // Tolerant read: sessions stored before per-exercise units existed have none.
  const unit: WeightUnit = exercise.weightUnit ?? exercise.sets[0]?.weightUnit ?? 'kg';

  const setCount = exercise.sets.length;
  const setsInOtherUnit = useMemo(
    () => exercise.sets.filter(set => set.weightUnit !== unit).length,
    [exercise.sets, unit],
  );

  const changeUnit = useCallback(
    (next: WeightUnit) => {
      if (next === unit) {
        return;
      }
      // The unit is metadata on the row; the numbers stay untouched until the
      // user explicitly converts them, so nothing is silently rewritten.
      onPatch({weightUnit: next});
    },
    [onPatch, unit],
  );

  const commitRest = useCallback(
    (value: number) => {
      setRestDraft(value);
      onPatch({restSeconds: value});
    },
    [onPatch],
  );

  return (
    <Sheet visible={visible} onDismiss={onDismiss} title="Edit exercise" scrollable>
      <View style={{gap: 18}}>
        <View style={{gap: 8}}>
          <FieldLabel text="Exercise name" />
          <TextField
            label="Name"
            value={exercise.name}
            onChangeText={name => onPatch({name})}
            placeholder="Incline Press"
            editable={!readOnly}
            accessibilityLabel="Exercise name"
          />
        </View>

        <View style={{gap: 8}}>
          <FieldLabel text="Muscle targeted" />
          <TextField
            label="Muscle"
            value={exercise.muscleGroup ?? ''}
            onChangeText={muscleGroup => onPatch({muscleGroup})}
            placeholder="Chest"
            editable={!readOnly}
            accessibilityLabel="Muscle targeted"
          />
          <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
            {MUSCLE_SUGGESTIONS.map(muscle => {
              const selected = exercise.muscleGroup === muscle;
              return (
                <Chip
                  key={muscle}
                  label={muscle}
                  selected={selected}
                  onPress={readOnly ? undefined : () => onPatch({muscleGroup: muscle})}
                />
              );
            })}
          </View>
        </View>

        <Divider />

        <View style={{gap: 10}}>
          <FieldLabel text="Rest between sets" />
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
            <NumberStepper
              value={restDraft}
              onChange={value => commitRest(value)}
              step={15}
              min={0}
              max={900}
              suffix="s"
              width={124}
            />
            <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
              {formatRestLabel(restDraft)}
            </AppText>
          </View>
          <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
            {REST_PRESETS.map(preset => (
              <Chip
                key={preset}
                label={formatRestLabel(preset)}
                selected={restDraft === preset}
                onPress={readOnly ? undefined : () => commitRest(preset)}
              />
            ))}
          </View>
        </View>

        <View style={{gap: 8}}>
          <FieldLabel text="Target reps" />
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
            <NumberStepper
              value={exercise.sets[0]?.reps ?? 0}
              onChange={reps => {
                const rest = [...exercise.sets];
                for (let i = 0; i < rest.length; i++) {
                  rest[i] = {...rest[i], reps};
                }
                onPatch({sets: rest});
              }}
              step={1}
              min={0}
              max={999}
              width={124}
            />
            <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
              Applied to all {setCount} {setCount === 1 ? 'set' : 'sets'}
            </AppText>
          </View>
        </View>

        <Divider />

        <View style={{gap: 8}}>
          <FieldLabel text="Weight unit for this exercise" />
          <SegmentedButtons
            options={[
              {value: 'kg', label: 'Kilograms'},
              {value: 'lb', label: 'Pounds'},
            ]}
            value={unit}
            onChange={(next: WeightUnit) => changeUnit(next)}
          />
          {setsInOtherUnit > 0 ? (
            <View
              style={{
                gap: 8,
                padding: 12,
                borderRadius: theme.shape.medium,
                backgroundColor: withAlpha(theme.colors.primary, 0.08),
              }}>
              <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
                {setsInOtherUnit} of {setCount} logged{' '}
                {setsInOtherUnit === 1 ? 'set is' : 'sets are'} still recorded in the
                other unit. Convert them to keep this exercise consistent.
              </AppText>
              <Button
                label={`Convert ${setCount} ${setCount === 1 ? 'set' : 'sets'} to ${unit.toUpperCase()}`}
                icon="swap-vert"
                variant="tonal"
                onPress={() => onConvertSets(unit)}
              />
            </View>
          ) : null}
        </View>

        <Button label="Done" onPress={onDismiss} />
      </View>
    </Sheet>
  );
}

function FieldLabel({text}: {text: string}) {
  const theme = useTheme();
  return (
    <AppText variant="labelLarge" color={theme.colors.onSurfaceVariant}>
      {text}
    </AppText>
  );
}

function formatRestLabel(seconds: number): string {
  if (seconds < 60) {
    return `${seconds}s`;
  }
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest === 0 ? `${minutes} min` : `${minutes}:${String(rest).padStart(2, '0')}`;
}

/** Exported for the card, which shows the unit in the "Load" column header. */
export function convertExerciseSets(
  exercise: WorkoutExercise,
  unit: WeightUnit,
): WorkoutExercise['sets'] {
  return exercise.sets.map(set =>
    set.weightUnit === unit
      ? set
      : {
          ...set,
          weight: roundPlateWeight(convert(set.weight, set.weightUnit, unit)),
          weightUnit: unit,
        },
  );
}

/**
 * Rounds to the smallest plate increment that actually exists, so 225.4 lb does
 * not linger in the log where no gym has a 0.4 lb plate.
 */
function roundPlateWeight(value: number): number {
  const increment = value >= 100 ? 5 : value >= 20 ? 2.5 : 1;
  return Math.round(value / increment) * increment;
}
