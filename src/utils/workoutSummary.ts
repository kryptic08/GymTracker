import {WorkoutSession} from '../types/workout';
import {
  calculateCompletedSets,
  calculateTotalReps,
  calculateWorkoutDuration,
  calculateWorkoutVolume,
  estimateCalories,
  sessionProgress,
} from './calculations';
import {formatDuration, formatLongDate, formatShortDate} from './dateUtils';
import {isCompletedSet} from './weightUtils';

export type WorkoutSummaryTotals = {
  durationSeconds: number;
  exerciseCount: number;
  setCount: number;
  completedSetCount: number;
  totalReps: number;
  volumeValue: number;
  volumeUnit: string;
  volumeMixed: boolean;
  calories: number;
};

export function summariseSession(
  session: WorkoutSession,
  bodyWeightKg: number,
): WorkoutSummaryTotals {
  const sets = session.exercises.flatMap(e => e.sets);
  const volume = calculateWorkoutVolume(session);
  const durationSeconds = calculateWorkoutDuration(session);
  const completedSetCount = calculateCompletedSets(sets);
  return {
    durationSeconds,
    exerciseCount: session.exercises.length,
    setCount: sets.length,
    completedSetCount,
    totalReps: calculateTotalReps(sets),
    volumeValue: volume.value,
    volumeUnit: volume.unit,
    volumeMixed: volume.mixed,
    calories: estimateCalories({
      durationSeconds,
      bodyWeightKg,
      totalVolumeKg: volume.unit === 'kg' ? volume.value : volume.value * 0.45359237,
      completedSets: completedSetCount,
    }),
  };
}

function plural(count: number, word: string): string {
  return count === 1 ? word : `${word}s`;
}

export function formatVolume(value: number, unit: string): string {
  const rounded = Math.round(value);
  return `${rounded.toLocaleString('en-US')} ${unit}`;
}

/**
 * Plain-text summary for the clipboard. Deliberately unformatted and stable so
 * it pastes cleanly into notes apps, spreadsheets or a coach's chat.
 */
export function generateWorkoutSummary(
  session: WorkoutSession,
  bodyWeightKg: number,
): string {
  const totals = summariseSession(session, bodyWeightKg);
  const lines: string[] = [];

  lines.push('GYM SESSION');
  lines.push(formatLongDate(session.date));
  lines.push(session.templateName.toUpperCase());
  lines.push('');

  lines.push(`Duration: ${formatDuration(totals.durationSeconds)}`);
  lines.push(`Exercises: ${totals.exerciseCount}`);
  lines.push(`Sets: ${totals.setCount}`);
  lines.push(`Completed: ${totals.completedSetCount}`);
  lines.push(`Total Reps: ${totals.totalReps}`);
  lines.push(`Total Volume: ${formatVolume(totals.volumeValue, totals.volumeUnit)}`);
  if (totals.volumeMixed) {
    lines.push('(volume converted to a single unit)');
  }
  if (totals.calories > 0) {
    lines.push(`Estimated Calories: ~${totals.calories} kcal`);
    lines.push('(rough estimate, not a measured value)');
  }

  const done = session.exercises.filter(e => e.sets.some(isCompletedSet));
  if (done.length > 0) {
    lines.push('');
    for (const exercise of done) {
      lines.push(exercise.name);
      for (const set of exercise.sets.filter(isCompletedSet)) {
        const weight = Number.isInteger(set.weight) ? set.weight : set.weight.toFixed(1);
        lines.push(`${weight} ${set.weightUnit} x ${set.reps}`);
      }
    }
  }

  lines.push('');
  lines.push('Workout completed.');
  return lines.join('\n');
}

/** One-line recap used on the Home screen's "recent workouts" strip. */
export function describeSessionProgress(session: WorkoutSession): string {
  const p = sessionProgress(session);
  return `${p.completedSets} / ${p.totalSets} ${plural(p.totalSets, 'set')} · ${formatDuration(
    calculateWorkoutDuration(session),
  )}`;
}

export function formatVolumeDelta(current: number, previous: number, unit: string): string {
  const delta = current - previous;
  if (Math.abs(delta) < 0.05) {
    return 'No change';
  }
  const sign = delta > 0 ? '+' : '-';
  return `${sign}${formatVolume(Math.abs(delta), unit)}`;
}

export function relativeDayLabel(dateKey: string, today: string): string {
  if (dateKey === today) {
    return 'Today';
  }
  return formatShortDate(dateKey);
}
