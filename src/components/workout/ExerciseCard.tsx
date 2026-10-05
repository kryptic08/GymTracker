import React, {useCallback, useMemo, useState} from 'react';
import {LayoutAnimation, Platform, StyleProp, TextInput, UIManager, View, ViewStyle} from 'react-native';

import {Icon} from '../../theme/Icon';
import {typeStyle, useTheme} from '../../theme/ThemeProvider';
import {withAlpha} from '../../theme/colorScheme';
import {WorkoutExercise, WorkoutSet} from '../../types/workout';
import {calculateTotalReps, exerciseProgress} from '../../utils/calculations';
import {formatRestTime} from '../../utils/dateUtils';
import {unitLabel} from '../../utils/weightUtils';
import {AppText} from '../m3/AppText';
import {Divider, PressableSurface} from '../m3/Surface';
import {Dialog} from '../m3/Sheet';
import {Button, IconButton} from '../m3/Button';
import {LinearProgress} from '../m3/Progress';
import {SetRow} from './SetRow';
import {RestTargetBadge} from './RestTimer';
import {ExerciseEditorSheet, convertExerciseSets} from './ExerciseEditor';



export type ExerciseCardProps = {
  exercise: WorkoutExercise;
  index: number;
  previousSets: WorkoutSet[];
  vibrateOnSet: boolean;
  onPatch: (patch: Partial<WorkoutExercise>) => void;
  onPatchSet: (setId: string, patch: Partial<WorkoutSet>) => void;
  onAddSet: () => void;
  onRemoveSet: (setId: string) => void;
  onInsertSetAfter: (setId: string) => void;
  /** Steps this exercise one slot up or down in the session. */
  onMove: (direction: -1 | 1) => void;
  isFirst: boolean;
  isLast: boolean;
  onRemove: () => void;
  onRestStarted: (seconds: number, label: string) => void;
  readOnly?: boolean;
  style?: StyleProp<ViewStyle>;
};

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export const ExerciseCard = React.memo(function ExerciseCard({
  exercise,
  index,
  previousSets,
  vibrateOnSet,
  onPatch,
  onPatchSet,
  onAddSet,
  onRemoveSet,
  onInsertSetAfter,
  onMove,
  isFirst,
  isLast,
  onRemove,
  onRestStarted,
  readOnly = false,
  style,
}: ExerciseCardProps) {
  const theme = useTheme();
  const [expanded, setExpanded] = useState(!readOnly);
  const [notesOpen, setNotesOpen] = useState(Boolean(exercise.notes));
  const [editorOpen, setEditorOpen] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);

  const onRequestRemove = useCallback(() => setRemoveOpen(true), []);
  const confirmRemove = useCallback(() => {
    setRemoveOpen(false);
    onRemove();
  }, [onRemove]);

  const progress = useMemo(() => exerciseProgress(exercise), [exercise]);
  const totalReps = useMemo(
    () => calculateTotalReps(exercise.sets),
    [exercise.sets],
  );
  const done = progress.done;
  const setCount = exercise.sets.length;

  const animate = useCallback((next: () => void) => {
    LayoutAnimation.configureNext({
      duration: 180,
      create: {type: 'easeInEaseOut', property: 'opacity'},
      update: {type: 'easeInEaseOut'},
      delete: {type: 'easeInEaseOut', property: 'opacity'},
    });
    next();
  }, []);

  const toggleExpanded = useCallback(() => {
    animate(() => setExpanded(value => !value));
  }, [animate]);

  const previousFor = useCallback(
    (setIndex: number) => previousSets[setIndex],
    [previousSets],
  );

  return (
    <View
      style={[
        {
          borderRadius: theme.shape.extraLarge,
          backgroundColor: theme.colors.surfaceContainerLow,
          borderWidth: 1,
          borderColor: done ? withAlpha(theme.colors.primary, 0.4) : theme.colors.outlineVariant,
          overflow: 'hidden',
        },
        style,
      ]}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingLeft: 16,
          paddingRight: 6,
          paddingVertical: 12,
        }}>
        <View
          style={{
            width: 30,
            height: 30,
            borderRadius: 15,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: done ? theme.colors.primary : theme.colors.surfaceContainerHighest,
          }}>
          {done ? (
            <Icon name="check" size={17} color={theme.colors.onPrimary} />
          ) : (
            <AppText variant="labelLarge" color={theme.colors.onSurfaceVariant}>
              {index + 1}
            </AppText>
          )}
        </View>

        <View style={{flex: 1, gap: 3}}>
          <AppText
            variant="titleMedium"
            color={theme.colors.onSurface}
            numberOfLines={expanded ? 3 : 1}>
            {exercise.name}
          </AppText>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap'}}>
            {exercise.muscleGroup ? (
              <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
                {exercise.muscleGroup}
              </AppText>
            ) : null}
            <RestTargetBadge seconds={exercise.restSeconds} />
            <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant}>
              {progress.completed}/{progress.total} sets · {totalReps} reps
            </AppText>
          </View>
        </View>

        {!readOnly ? (
          <View style={{flexDirection: 'row', alignItems: 'center'}}>
            <IconButton
              icon="arrow-upward"
              size={20}
              disabled={isFirst}
              onPress={() => onMove(-1)}
              accessibilityLabel={`Move ${exercise.name} up`}
              accessibilityHint={
                isFirst ? 'Already the first exercise' : 'Swaps with the exercise above'
              }
            />
            <IconButton
              icon="arrow-downward"
              size={20}
              disabled={isLast}
              onPress={() => onMove(1)}
              accessibilityLabel={`Move ${exercise.name} down`}
              accessibilityHint={
                isLast ? 'Already the last exercise' : 'Swaps with the exercise below'
              }
            />
            <IconButton
              icon={expanded ? 'chevron-up' : 'chevron-down'}
              size={20}
              onPress={toggleExpanded}
              accessibilityLabel={expanded ? `Collapse ${exercise.name}` : `Expand ${exercise.name}`}
            />
            <IconButton
              icon="more-vert"
              size={20}
              onPress={() => setEditorOpen(true)}
              accessibilityLabel={`Edit ${exercise.name}`}
            />
          </View>
        ) : null}
      </View>

      {progress.total > 0 ? (
        <LinearProgress progress={progress.completed / progress.total} />
      ) : null}

      {expanded ? (
        <View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              paddingHorizontal: 16,
              paddingTop: 10,
              paddingBottom: 4,
            }}>
            <HeaderCell style={{width: 34}} label="#" />
            <HeaderCell
              style={{flex: 1}}
              label={unitLabel(exercise.weightUnit ?? exercise.sets[0]?.weightUnit ?? 'kg')}
            />
            <HeaderCell style={{flex: 1}} label="Reps" />
            <HeaderCell style={{width: 40}} label="RPE" align="center" />
            <HeaderCell style={{width: 88}} label={readOnly ? '' : 'Done'} />
          </View>

          <Divider />

          {true ? exercise.sets.map((set, setIndex) => {
            const previous = previousFor(setIndex);
            return (
              <SetRow
                key={set.id}
                set={set}
                index={setIndex}
                isLast={setIndex === exercise.sets.length - 1}
                previousWeight={previous?.weight}
                previousUnit={previous?.weightUnit}
                previousReps={previous?.reps}
                restSeconds={exercise.restSeconds}
                vibrateOnSet={vibrateOnSet}
                readOnly={readOnly}
                onChange={patch => onPatchSet(set.id, patch)}
                onRemove={() => onRemoveSet(set.id)}
                onAddAfter={() => onInsertSetAfter(set.id)}
                onRestDone={label =>
                  onRestStarted(exercise.restSeconds || 90, `${exercise.name} · ${label}`)
                }
              />
            );
          }) : null}

          {/*
            The action bar has to survive a long exercise name, a long rest label
            and a narrow screen at the same time. The trailing controls are held
            at `flexShrink: 0` so they keep their full touch targets, and the
            chips in front of them absorb every bit of pressure by ellipsizing.
            The row deliberately does not wrap: wrapping used to split the
            controls onto a second line, and the card's `overflow: hidden` used
            to clip them out of reach entirely.
          */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              paddingHorizontal: 16,
              paddingVertical: 10,
            }}>
            {!readOnly ? (
              <>
                <QuickAction
                  icon="add"
                  label="Add set"
                  onPress={() => animate(onAddSet)}
                />
                <QuickAction
                  icon="timer"
                  label={`Rest ${formatRestTime(exercise.restSeconds)}`}
                  onPress={() =>
                    onRestStarted(exercise.restSeconds || 90, exercise.name)
                  }
                />
                <View style={{flex: 1, minWidth: 0, flexShrink: 1}} />
                {/* Never shrinks: these are the destructive/reorder controls and
                    they have to stay tappable no matter how tight the row gets. */}
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    flexShrink: 0,
                    gap: 2,
                  }}>
                  <IconButton
                    icon="edit"
                    size={18}
                    onPress={() => setEditorOpen(true)}
                    accessibilityLabel={`Edit ${exercise.name}`}
                  />
                  <IconButton
                    icon="delete"
                    size={18}
                    color={theme.colors.error}
                    onPress={onRequestRemove}
                    accessibilityLabel={`Remove ${exercise.name}`}
                  />
                </View>
              </>
            ) : (
              <View style={{flex: 1}} />
            )}
          </View>

          <Divider />

          <View style={{paddingHorizontal: 16, paddingVertical: 4}}>
            {!notesOpen && !exercise.notes ? (
              <QuickAction
                icon="notes"
                label="Add note"
                tone="quiet"
                onPress={() => setNotesOpen(true)}
              />
            ) : (
              <View style={{gap: 6, paddingVertical: 8}}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}>
                  <AppText variant="labelMedium" color={theme.colors.onSurfaceVariant}>
                    Exercise note
                  </AppText>
                  {!readOnly ? (
                    <IconButton
                      icon="close"
                      size={16}
                      onPress={() => {
                        onPatch({notes: undefined});
                        setNotesOpen(false);
                      }}
                      accessibilityLabel="Remove note"
                    />
                  ) : null}
                </View>
                <NoteBody
                  value={exercise.notes ?? ''}
                  onChange={notes => onPatch({notes})}
                  readOnly={readOnly}
                />
              </View>
            )}
          </View>
        </View>
      ) : null}

      <ExerciseEditorSheet
        visible={editorOpen}
        onDismiss={() => setEditorOpen(false)}
        exercise={exercise}
        onPatch={onPatch}
        onConvertSets={unit =>
          onPatch({weightUnit: unit, sets: convertExerciseSets(exercise, unit)})
        }
        readOnly={readOnly}
      />

      {/*
        Deleting an exercise throws away every set logged against it, so it is
        confirmed rather than fired from a crowded toolbar.
      */}
      <Dialog
        visible={removeOpen}
        onDismiss={() => setRemoveOpen(false)}
        title={`Remove ${exercise.name}?`}
        subtitle={
          setCount
            ? `${setCount} logged ${setCount === 1 ? 'set' : 'sets'} will be deleted with it.`
            : 'This exercise has no logged sets.'
        }
        confirmLabel="Remove"
        confirmDestructive
        onConfirm={confirmRemove}>
        <Button
          label="Keep it"
          variant="text"
          onPress={() => setRemoveOpen(false)}
        />
      </Dialog>
    </View>
  );
});

function NoteBody({
  value,
  onChange,
  readOnly,
}: {
  value: string;
  onChange: (value: string) => void;
  readOnly: boolean;
}) {
  const theme = useTheme();
  const [text, setText] = useState(value);

  if (readOnly) {
    return (
      <AppText variant="bodyMedium" color={theme.colors.onSurfaceVariant}>
        {value || '—'}
      </AppText>
    );
  }

  return (
    <TextInput
      value={text}
      onChangeText={next => {
        setText(next);
        onChange(next);
      }}
      placeholder="Add a cue for this exercise…"
      placeholderTextColor={withAlpha(theme.colors.onSurfaceVariant, 0.6)}
      selectionColor={theme.colors.primary}
      underlineColorAndroid="transparent"
      multiline
      accessibilityLabel="Exercise note"
      style={[
        typeStyle(theme, 'bodyMedium'),
        {color: theme.colors.onSurface, minHeight: 24, paddingVertical: 4, textAlignVertical: 'top'},
      ]}
    />
  );
}

function HeaderCell({
  label,
  style,
  align = 'center',
}: {
  label: string;
  style?: StyleProp<ViewStyle>;
  align?: ViewStyle['alignItems'];
}) {
  const theme = useTheme();
  return (
    <View style={[{alignItems: align}, style]}>
      <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant}>
        {label}
      </AppText>
    </View>
  );
}

function QuickAction({
  icon,
  label,
  onPress,
  tone = 'normal',
}: {
  icon: Parameters<typeof Icon>[0]['name'];
  label: string;
  onPress: () => void;
  tone?: 'normal' | 'quiet';
}) {
  const theme = useTheme();
  const foreground =
    tone === 'quiet' ? theme.colors.onSurfaceVariant : theme.colors.onSecondaryContainer;

  return (
    <PressableSurface
      onPress={onPress}
      backgroundColor={tone === 'quiet' ? 'transparent' : theme.colors.secondaryContainer}
      borderless
      borderRadius={theme.shape.full}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        height: 34,
        paddingHorizontal: 12,
        borderRadius: theme.shape.full,
        // Yield space to the trailing controls instead of pushing them out of
        // the card, where `overflow: hidden` would make them untappable.
        flexShrink: 1,
        minWidth: 0,
      }}>
      <Icon name={icon} size={16} color={foreground} />
      <AppText variant="labelLarge" color={foreground} numberOfLines={1} style={{flexShrink: 1}}>
        {label}
      </AppText>
    </PressableSurface>
  );
}
