import {
  WorkoutExercise,
  WorkoutSession,
  WorkoutSet,
  WeightUnit,
} from '../types/workout';
import {isCompletedSet, toKg} from './weightUtils';

/* ------------------------------------------------------------------ *
 * Volume
 * ------------------------------------------------------------------ */

export function calculateSetVolume(set: WorkoutSet): number {
  if (!isCompletedSet(set) || set.weight <= 0) {
    return 0;
  }
  return set.weight * set.reps;
}

export type VolumeBreakdown = {
  /** Total expressed in `unit`. */
  value: number;
  unit: WeightUnit;
  /** True when the session mixes kg and lb, so the UI must say so. */
  mixed: boolean;
  byUnit: Record<WeightUnit, number>;
};

/**
 * Sums set volume. Mixed-unit sessions are *converted*, never concatenated:
 * everything is normalised to the dominant unit (the one used by the most
 * completed sets, ties broken by the first completed set) and `mixed` is set so
 * the UI can render an explicit "converted from lb" note.
 */
function sumVolume(sets: WorkoutSet[]): VolumeBreakdown {
  const completed = sets.filter(isCompletedSet);
  const byUnit: Record<WeightUnit, number> = {kg: 0, lb: 0};
  const counts: Record<WeightUnit, number> = {kg: 0, lb: 0};

  for (const set of completed) {
    byUnit[set.weightUnit] += calculateSetVolume(set);
    counts[set.weightUnit] += 1;
  }

  const hasKg = counts.kg > 0;
  const hasLb = counts.lb > 0;
  let unit: WeightUnit = 'kg';
  if (hasLb && !hasKg) {
    unit = 'lb';
  } else if (hasKg && hasLb) {
    unit = counts.kg >= counts.lb ? 'kg' : 'lb';
  }

  const totalKg = completed.reduce(
    (acc, s) => acc + toKg(calculateSetVolume(s), s.weightUnit),
    0,
  );
  const value = unit === 'kg' ? totalKg : totalKg / 0.45359237;

  return {value, unit, mixed: hasKg && hasLb, byUnit};
}

export function calculateExerciseVolume(exercise: WorkoutExercise): VolumeBreakdown {
  return sumVolume(exercise.sets);
}

export function calculateWorkoutVolume(session: WorkoutSession): VolumeBreakdown {
  return sumVolume(session.exercises.flatMap(e => e.sets));
}

export function calculateSetVolumeKg(set: WorkoutSet): number {
  return toKg(calculateSetVolume(set), set.weightUnit);
}

/* ------------------------------------------------------------------ *
 * Reps / sets
 * ------------------------------------------------------------------ */

export function calculateTotalReps(sets: WorkoutSet[]): number {
  return sets.filter(isCompletedSet).reduce((acc, s) => acc + s.reps, 0);
}

export function calculateTotalSets(sets: WorkoutSet[]): number {
  return sets.length;
}

export function calculateCompletedSets(sets: WorkoutSet[]): number {
  return sets.filter(isCompletedSet).length;
}

export function exerciseProgress(exercise: WorkoutExercise): {
  total: number;
  completed: number;
  done: boolean;
} {
  const total = exercise.sets.length;
  const completed = calculateCompletedSets(exercise.sets);
  return {total, completed, done: total > 0 && completed === total};
}

export function sessionProgress(session: WorkoutSession): {
  totalExercises: number;
  doneExercises: number;
  totalSets: number;
  completedSets: number;
  allSetsDone: boolean;
  hasAnyWork: boolean;
} {
  const totalSets = session.exercises.reduce((a, e) => a + e.sets.length, 0);
  const completedSets = session.exercises.reduce(
    (a, e) => a + calculateCompletedSets(e.sets),
    0,
  );
  const doneExercises = session.exercises.filter(
    e => exerciseProgress(e).done,
  ).length;
  return {
    totalExercises: session.exercises.length,
    doneExercises,
    totalSets,
    completedSets,
    allSetsDone: totalSets > 0 && completedSets === totalSets,
    hasAnyWork: completedSets > 0,
  };
}

/* ------------------------------------------------------------------ *
 * Duration
 * ------------------------------------------------------------------ */

export function calculateWorkoutDuration(session: WorkoutSession): number {
  if (typeof session.durationSeconds === 'number') {
    return Math.max(0, session.durationSeconds);
  }
  if (!session.startedAt) {
    return 0;
  }
  const end = session.completedAt ? new Date(session.completedAt).getTime() : Date.now();
  return Math.max(0, Math.round((end - new Date(session.startedAt).getTime()) / 1000));
}

/* ------------------------------------------------------------------ *
 * Calories — deliberately labelled a rough estimate everywhere it is shown
 * ------------------------------------------------------------------ */

/** MET values for generic resistance training, keyed by volume density. */
const MET_LOW = 4.5;
const MET_HIGH = 6.5;

/**
 * MET-based estimate: `kcal = MET × 3.5 × kg / 200 × minutes`.
 * MET is interpolated from the training volume per minute, which is the only
 * cheap signal available without heart-rate data. This is a *rough* estimate
 * and is never presented as a measured value.
 */
export function estimateCalories(input: {
  durationSeconds: number;
  bodyWeightKg: number;
  totalVolumeKg: number;
  completedSets: number;
}): number {
  const minutes = input.durationSeconds / 60;
  if (minutes <= 0 || input.bodyWeightKg <= 0) {
    return 0;
  }
  const volumePerMinute = input.totalVolumeKg / minutes;
  const ratio = volumePerMinute / 150;
  const t = Math.max(0, Math.min(1, ratio));
  const met = MET_LOW + (MET_HIGH - MET_LOW) * t;
  const kcal = (met * 3.5 * input.bodyWeightKg * minutes) / 200;
  return Math.max(0, Math.round(kcal / 5) * 5);
}

/* ------------------------------------------------------------------ *
 * Personal records
 * ------------------------------------------------------------------ */

/**
 * Epley one-rep-max estimate. Only meaningful for a handful of reps, and it is
 * an extrapolation, so callers must label it as estimated.
 */
export function estimateOneRepMax(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) {
    return 0;
  }
  if (reps === 1) {
    return weight;
  }
  return weight * (1 + reps / 30);
}

export type PersonalRecord = {
  kind: 'heaviest' | 'mostReps' | 'highestVolume' | 'estimated1RM';
  label: string;
  value: number;
  unit: WeightUnit | 'reps';
  achievedAt: string;
  setNumber: number;
  estimated?: boolean;
  weight?: number;
  reps?: number;
};

export function findPersonalRecords(
  history: Array<{date: string; sets: WorkoutSet[]}>,
  unit: WeightUnit,
): PersonalRecord[] {
  const rows: Array<PersonalRecord> = [];

  for (const entry of history) {
    for (const set of entry.sets) {
      if (!isCompletedSet(set) || set.weight <= 0) {
        continue;
      }
      const base = {
        achievedAt: entry.date,
        setNumber: set.setNumber,
        weight: set.weight,
        reps: set.reps,
      };
      rows.push({
        ...base,
        kind: 'heaviest',
        label: 'Heaviest weight',
        value: set.weight,
        unit,
        estimated: false,
      });
      rows.push({
        ...base,
        kind: 'mostReps',
        label: 'Most reps',
        value: set.reps,
        unit: 'reps',
        estimated: false,
      });
      rows.push({
        ...base,
        kind: 'highestVolume',
        label: 'Highest set volume',
        value: set.weight * set.reps,
        unit,
        estimated: false,
      });
      rows.push({
        ...base,
        kind: 'estimated1RM',
        label: 'Estimated 1RM',
        value: estimateOneRepMax(set.weight, set.reps),
        unit,
        estimated: true,
      });
    }
  }

  if (rows.length === 0) {
    return [];
  }

  const out: PersonalRecord[] = [];
  const kinds: PersonalRecord['kind'][] = [
    'heaviest',
    'mostReps',
    'highestVolume',
    'estimated1RM',
  ];
  for (const kind of kinds) {
    const best = rows
      .filter(r => r.kind === kind)
      .reduce((a, b) => (b.value > a.value ? b : a));
    out.push(best);
  }
  return out;
}
