import {findPersonalRecords} from '../utils/calculations';
import {
  AppData,
  Exercise,
  ScheduleValue,
  WeightUnit,
  WorkoutExercise,
  WorkoutSession,
  WorkoutSet,
  WorkoutTemplate,
} from '../types/workout';
import {isCompletedSet} from '../utils/weightUtils';

/** Reads the workout assigned to a date: per-date override first, weekly default second. */
export function templateIdForDate(
  data: AppData,
  dateKey: string,
): {value: ScheduleValue; isOverride: boolean} {
  if (Object.prototype.hasOwnProperty.call(data.scheduleOverrides, dateKey)) {
    return {value: data.scheduleOverrides[dateKey], isOverride: true};
  }
  const weekday = new Date(
    Number(dateKey.slice(0, 4)),
    Number(dateKey.slice(5, 7)) - 1,
    Number(dateKey.slice(8, 10)),
  ).getDay();
  return {value: data.schedule[weekday as keyof typeof data.schedule], isOverride: false};
}

export function templateForDate(
  data: AppData,
  dateKey: string,
): WorkoutTemplate | null {
  const {value} = templateIdForDate(data, dateKey);
  if (!value) {
    return null;
  }
  return data.templates.find(t => t.id === value) ?? null;
}

/**
 * Unit to use on a given date.
 *
 * The day override exists so someone who trains at a pound-based gym and a
 * kilo-based one in the same week does not have to keep editing a global
 * setting. No override for the day means "follow the app-wide default".
 */
export function unitForDate(data: AppData, dateKey: string): WeightUnit {
  return data.meta.unitByDate?.[dateKey] ?? data.settings.preferredUnit;
}

/** True when the day carries its own unit rather than inheriting the default. */
export function hasUnitOverrideForDate(data: AppData, dateKey: string): boolean {
  return data.meta.unitByDate?.[dateKey] != null;
}

export function findTemplate(data: AppData, id: string | null): WorkoutTemplate | null {
  if (!id) {
    return null;
  }
  return data.templates.find(t => t.id === id) ?? null;
}

export function sessionForDate(
  data: AppData,
  dateKey: string,
): WorkoutSession | null {
  return data.sessions.find(s => s.date === dateKey) ?? null;
}

export function activeSession(data: AppData): WorkoutSession | null {
  if (data.meta.activeSessionId) {
    const byId = data.sessions.find(s => s.id === data.meta.activeSessionId);
    if (byId && byId.status === 'in_progress') {
      return byId;
    }
  }
  // A single in-progress session is the invariant; this is the safety net if the
  // pointer was ever lost.
  return data.sessions.find(s => s.status === 'in_progress') ?? null;
}

export function completedSessions(data: AppData): WorkoutSession[] {
  return data.sessions
    .filter(s => s.status === 'completed')
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function exerciseLibrary(data: AppData): Map<string, Exercise> {
  return new Map(data.exercises.map(e => [e.id, e]));
}

/**
 * The most recent *other* session that logged this exercise, newest first.
 * `excludeSessionId` keeps a session from being its own "last time".
 */
export function previousPerformance(
  data: AppData,
  exerciseId: string,
  excludeSessionId?: string,
): {date: string; sessionId: string; sets: WorkoutExercise['sets']} | null {
  const ordered = [...data.sessions].sort((a, b) =>
    a.date < b.date ? 1 : a.date > b.date ? -1 : 0,
  );
  for (const session of ordered) {
    if (session.id === excludeSessionId || session.status !== 'completed') {
      continue;
    }
    const row = session.exercises.find(e => e.exerciseId === exerciseId);
    const sets = row?.sets.filter(isCompletedSet);
    if (row && sets && sets.length > 0) {
      return {date: session.date, sessionId: session.id, sets};
    }
  }
  return null;
}

/** Every completed appearance of an exercise, newest first. */
export function exerciseHistory(
  data: AppData,
  exerciseId: string,
): Array<{date: string; sessionId: string; name: string; sets: WorkoutExercise['sets']}> {
  return data.sessions
    .filter(s => s.status === 'completed')
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .flatMap(session => {
      const row = session.exercises.find(e => e.exerciseId === exerciseId);
      const sets = row?.sets.filter(isCompletedSet) ?? [];
      if (sets.length === 0) {
        return [];
      }
      return [
        {
          date: session.date,
          sessionId: session.id,
          name: row?.name ?? exerciseId,
          sets,
        },
      ];
    });
}

/** Latest weight/reps per exercise, used to prefill a fresh session. */
export function lastKnownPerformance(
  data: AppData,
): Record<string, {weight: number; weightUnit: WeightUnit; reps: number} | undefined> {
  const out: Record<string, {weight: number; weightUnit: WeightUnit; reps: number}> = {};
  const ordered = [...data.sessions].sort((a, b) =>
    a.date < b.date ? 1 : a.date > b.date ? -1 : 0,
  );
  for (const session of ordered) {
    if (session.status !== 'completed') {
      continue;
    }
    for (const row of session.exercises) {
      if (out[row.exerciseId]) {
        continue;
      }
      const done = row.sets.filter(isCompletedSet);
      const best = done.reduce<(typeof done)[number] | null>(
        (acc, s) => (acc == null || s.weight > acc.weight ? s : acc),
        null,
      );
      const last = done[done.length - 1];
      const source = best ?? last;
      if (source) {
        out[row.exerciseId] = {
          weight: source.weight,
          weightUnit: source.weightUnit,
          reps: source.reps,
        };
      }
    }
  }
  return out;
}

export function bodyWeightKg(settings: {
  bodyWeight?: number;
  bodyWeightUnit?: WeightUnit;
}): number {
  if (!settings.bodyWeight || settings.bodyWeight <= 0) {
    return 0;
  }
  const unit = settings.bodyWeightUnit ?? 'kg';
  return unit === 'kg' ? settings.bodyWeight : settings.bodyWeight * 0.45359237;
}

export function recentSessions(data: AppData, limit = 3): WorkoutSession[] {
  return [...data.sessions]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .slice(0, limit);
}

/**
 * How many all-time bests were set on a given day. A record counts only if no
 * *other* day matches it, so repeating an old PR never inflates the count.
 */
export function personalRecordsOn(data: AppData, session: WorkoutSession): number {
  const byExercise = new Map<string, WorkoutSet[]>();
  const dates = new Set<string>();
  for (const s of completedSessions(data)) {
    for (const exercise of s.exercises) {
      const completed = exercise.sets.filter(isCompletedSet);
      if (completed.length === 0) {
        continue;
      }
      dates.add(s.date);
      const bucket = byExercise.get(exercise.exerciseId || exercise.name) ?? [];
      bucket.push(...completed);
      byExercise.set(exercise.exerciseId || exercise.name, bucket);
    }
  }
  if (dates.size < 2) {
    return 0;
  }
  let count = 0;
  for (const [key, sets] of byExercise) {
    const history = completedSessions(data)
      .flatMap(s =>
        s.exercises
          .filter(e => (e.exerciseId || e.name) === key)
          .map(e => ({date: s.date, sets: e.sets})),
      )
      .filter(entry => entry.sets.length > 0);
    if (history.length < 2) {
      continue;
    }
    for (const record of findPersonalRecords(
      history,
      data.settings.preferredUnit,
    )) {
      if (record.achievedAt === session.date) {
        count += 1;
      }
    }
    void sets;
  }
  return count;
}
