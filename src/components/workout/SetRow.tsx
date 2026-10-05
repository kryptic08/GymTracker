import React, {useCallback, useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';

import {Icon} from '../../theme/Icon';
import {numpadFont} from '../../theme/typography';
import {useTheme} from '../../theme/ThemeProvider';
import {withAlpha} from '../../theme/colorScheme';
import {WorkoutSet} from '../../types/workout';
import {convert, formatWeight} from '../../utils/weightUtils';
import {nativeFeedback} from '../../native';
import {AppText} from '../m3/AppText';
import {PressableSurface} from '../m3/Surface';
import {Checkbox, TextField} from '../m3/Inputs';



export type SetRowProps = {
  set: WorkoutSet;
  index: number;
  isLast: boolean;
  previousWeight?: number;
  previousReps?: number;
  /** Unit the `previousWeight` figure is expressed in. */
  previousUnit?: 'kg' | 'lb';
  restSeconds: number;
  onChange: (patch: Partial<WorkoutSet>) => void;
  onRemove: () => void;
  onAddAfter: () => void;
  onRestDone: (label: string) => void;
  /** Haptic tick when a set is ticked off. */
  vibrateOnSet?: boolean;
  readOnly?: boolean;
};

const RPE_OPTIONS = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10];

export function SetRow({
  set,
  index,
  isLast,
  previousWeight,
  previousReps,
  previousUnit = 'kg',
  restSeconds,
  onChange,
  onRemove,
  onAddAfter,
  onRestDone,
  vibrateOnSet = false,
  readOnly = false,
}: SetRowProps) {
  const theme = useTheme();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({weight: '', reps: ''});
  const [showRpe, setShowRpe] = useState(set.rpe != null);

  const rowBackground = set.completed
    ? withAlpha(theme.colors.primary, 0.07)
    : set.isFailure
    ? withAlpha(theme.colors.error, 0.07)
    : 'transparent';

  // A set stores its weight in whatever unit it was entered in, so it is always
  // displayed in that same unit — no silent conversion under the user's fingers.
  const unit = set.weightUnit;
  const previousInUnit = previousWeight != null ? convert(previousWeight, previousUnit, unit) : undefined;

  useEffect(() => {
    if (!editing) {
      setDraft({
        weight: set.weight > 0 ? String(roundTo(set.weight)) : '',
        reps: set.reps > 0 ? String(set.reps) : '',
      });
    }
  }, [editing, set.weight, set.reps, unit]);

  const commit = useCallback(
    (nextDraft: {weight: string; reps: string}) => {
      const weight = nextDraft.weight.trim() === '' ? 0 : Number(nextDraft.weight);
      const reps = nextDraft.reps.trim() === '' ? 0 : Math.round(Number(nextDraft.reps));
      onChange({
        weight,
        weightUnit: unit,
        reps: Number.isFinite(reps) && reps >= 0 ? reps : 0,
      });
    },
    [unit, onChange],
  );

  const toggleComplete = useCallback(() => {
    const next = !set.completed;
    if (next && vibrateOnSet) {
      void nativeFeedback.vibrate(18);
    }
    onChange({completed: next});
    if (next && restSeconds > 0) {
      onRestDone(`Set ${index + 1}`);
    }
  }, [set.completed, index, restSeconds, onChange, onRestDone, vibrateOnSet]);

  const copyPrevious = useCallback(() => {
    onChange({
      reps: set.reps > 0 ? set.reps : previousReps ?? 8,
      weight: previousWeight != null ? convert(previousWeight, previousUnit, unit) : set.weight,
      weightUnit: unit,
    });
  }, [set.reps, set.weight, previousWeight, previousReps, previousUnit, unit, onChange]);

  const onWeightSubmit = useCallback(() => {
    commit({...draft, reps: draft.reps || String(previousReps ?? (set.reps || 8))});
    setEditing(false);
  }, [commit, draft, previousReps, set.reps]);

  return (
    <View
      style={[
        styles.row,
        {
          backgroundColor: rowBackground,
          borderColor: theme.colors.outlineVariant,
        },
      ]}>
      <View style={{width: 26, alignItems: 'center', justifyContent: 'center'}}>
        <AppText
          variant="titleMedium"
          numberOfLines={1}
          color={set.isFailure ? theme.colors.error : theme.colors.onSurfaceVariant}>
          {index + 1}
        </AppText>
        {set.isFailure ? (
          <Icon name="warning" size={12} color={theme.colors.error} filled />
        ) : null}
      </View>

      {editing && !readOnly ? (
        <View style={[styles.editor, {gap: 8}]}>
          <TextField
            numeric
            autoFocus
            keyboardType="decimal-pad"
            label={unit.toUpperCase()}
            value={draft.weight}
            onChangeText={weight => setDraft(d => ({...d, weight}))}
            onSubmitEditing={onWeightSubmit}
            returnKeyType="next"
            inputStyle={numpadFont}
            style={{flex: 1}}
          />
          <TextField
            numeric
            keyboardType="number-pad"
            label="REPS"
            value={draft.reps}
            onChangeText={reps => setDraft(d => ({...d, reps}))}
            onSubmitEditing={onWeightSubmit}
            returnKeyType="done"
            inputStyle={numpadFont}
            style={{flex: 1}}
          />
          <PressableSurface
            onPress={onWeightSubmit}
            backgroundColor={theme.colors.primary}
            borderless
            borderRadius={theme.shape.full}
            accessibilityRole="button"
            accessibilityLabel="Save set"
            style={{width: 44, height: 44, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-end'}}>
            <Icon name="check" size={20} color={theme.colors.onPrimary} />
          </PressableSurface>
        </View>
      ) : (
        <>
          <PressableSurface
            onPress={() => !readOnly && setEditing(true)}
            backgroundColor="transparent"
            borderless
            borderRadius={theme.shape.small}
            accessibilityRole="button"
            accessibilityLabel={`Set ${index + 1}, ${formatWeight(
              set.weight,
              unit,
            )} for ${set.reps} reps`}
            style={[styles.cell, {borderColor: theme.colors.outlineVariant}]}>
            <AppText
              variant="titleMedium"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              color={set.weight > 0 ? theme.colors.onSurface : theme.colors.onSurfaceVariant}>
              {set.weight > 0 ? formatWeight(set.weight, unit) : '—'}
            </AppText>
            {previousInUnit != null && roundTo(previousInUnit) !== roundTo(set.weight) ? (
              <AppText
                variant="labelSmall"
                numberOfLines={1}
                color={withAlpha(theme.colors.onSurfaceVariant, 0.75)}>
                was {roundTo(previousInUnit)}
              </AppText>
            ) : null}
          </PressableSurface>

          <PressableSurface
            onPress={() => !readOnly && setEditing(true)}
            backgroundColor="transparent"
            borderless
            borderRadius={theme.shape.small}
            accessibilityRole="button"
            accessibilityLabel={`Set ${index + 1}, ${set.reps} reps`}
            style={[styles.cell, {borderColor: theme.colors.outlineVariant}]}>
            <AppText
              variant="titleMedium"
              numberOfLines={1}
              color={set.reps > 0 ? theme.colors.onSurface : theme.colors.onSurfaceVariant}>
              {set.reps > 0 ? set.reps : '—'}
            </AppText>
            {previousReps && set.reps !== previousReps ? (
              <AppText
                variant="labelSmall"
                numberOfLines={1}
                color={withAlpha(theme.colors.onSurfaceVariant, 0.75)}>
                was {previousReps}
              </AppText>
            ) : null}
          </PressableSurface>

          <View style={{width: 34, alignItems: 'center'}}>
            {showRpe && set.rpe != null ? (
              <PressableSurface
                onPress={() => !readOnly && setShowRpe(false)}
                backgroundColor={theme.colors.surfaceContainerHighest}
                borderless
                borderRadius={theme.shape.full}
                accessibilityRole="button"
                accessibilityLabel={`RPE ${set.rpe}, tap to change`}
                style={{width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18}}>
                <AppText variant="labelLarge" color={theme.colors.onSurfaceVariant}>
                  {set.rpe}
                </AppText>
              </PressableSurface>
            ) : (
              <PressableSurface
                onPress={() => !readOnly && setShowRpe(true)}
                backgroundColor="transparent"
                borderless
                accessibilityRole="button"
                accessibilityLabel="Set RPE"
                style={{width: 36, height: 36, alignItems: 'center', justifyContent: 'center'}}>
                <Icon name="bolt" size={17} color={withAlpha(theme.colors.onSurfaceVariant, 0.6)} />
              </PressableSurface>
            )}
          </View>

          <Checkbox
            checked={set.completed}
            onToggle={toggleComplete}
            label={`Complete set ${index + 1}`}
            showLabel={false}
            disabled={readOnly}
          />

          {!readOnly ? (
            <View style={{flexDirection: 'row'}}>
              {!isLast ? (
                <PressableSurface
                  onPress={copyPrevious}
                  backgroundColor="transparent"
                  borderless
                  accessibilityRole="button"
                  accessibilityLabel="Repeat previous set"
                  style={{width: 30, height: 40, alignItems: 'center', justifyContent: 'center'}}>
                  <Icon name="content-copy" size={16} color={theme.colors.onSurfaceVariant} />
                </PressableSurface>
              ) : (
                <PressableSurface
                  onPress={onAddAfter}
                  backgroundColor="transparent"
                  borderless
                  accessibilityRole="button"
                  accessibilityLabel="Add set"
                  style={{width: 30, height: 40, alignItems: 'center', justifyContent: 'center'}}>
                  <Icon name="add" size={18} color={theme.colors.onSurfaceVariant} />
                </PressableSurface>
              )}
              <PressableSurface
                onPress={onRemove}
                backgroundColor="transparent"
                borderless
                accessibilityRole="button"
                accessibilityLabel={`Delete set ${index + 1}`}
                style={{width: 30, height: 40, alignItems: 'center', justifyContent: 'center'}}>
                <Icon name="delete" size={17} color={withAlpha(theme.colors.error, 0.8)} />
              </PressableSurface>
            </View>
          ) : null}
        </>
      )}

      {!readOnly && set.completed ? (
        <RpeBar
          value={set.rpe}
          visible={showRpe}
          onChange={rpe => onChange({rpe})}
        />
      ) : null}
    </View>
  );
}

function RpeBar({
  value,
  visible,
  onChange,
}: {
  value?: number;
  visible: boolean;
  onChange: (rpe: number) => void;
}) {
  const theme = useTheme();
  if (!visible) {
    return null;
  }
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingLeft: 34,
        paddingRight: 12,
        paddingBottom: 8,
      }}>
      <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant}>
        RPE
      </AppText>
      {RPE_OPTIONS.map(option => {
        const active = value === option;
        return (
          <PressableSurface
            key={option}
            onPress={() => onChange(option)}
            backgroundColor={active ? theme.colors.primary : theme.colors.surfaceContainerHigh}
            borderless
            borderRadius={theme.shape.full}
            accessibilityRole="button"
            accessibilityLabel={`RPE ${option}`}
            accessibilityState={{selected: active}}
            style={{
              minWidth: 28,
              height: 28,
              paddingHorizontal: 6,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: theme.shape.full,
            }}>
            <AppText
              variant="labelSmall"
              color={active ? theme.colors.onPrimary : theme.colors.onSurfaceVariant}>
              {option}
            </AppText>
          </PressableSurface>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 12,
  },
  cell: {
    flex: 1,
    minWidth: 56,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  editor: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
});

function roundTo(value: number): string {
  return String(Math.round(value * 10) / 10);
}
