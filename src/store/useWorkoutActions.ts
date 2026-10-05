import {useCallback, useMemo} from 'react';

import {
  Exercise,
  WeightUnit,
  WorkoutExercise,
  WorkoutSession,
  WorkoutSet,
  WorkoutTemplate,
} from '../types/workout';
import {createId, nowIso} from '../utils/id';
import {convert, isCompletedSet, toKg} from '../utils/weightUtils';
import {todayKey} from '../utils/dateUtils';
import {useAppStore} from './AppStore';
import {createEmptySession, createSet, materialiseSessionExercises} from './reducer';
import {
  bodyWeightKg,
  lastKnownPerformance,
  previousPerformance,
  sessionForDate,
  templateForDate,
  unitForDate,
} from './selectors';

/**
 * Every mutation a workout needs, expressed as intent ("add a set", "use
 * previous") rather than as reducer plumbing. Components call these; the store
 * handles persistence.
 */
export function useWorkoutActions() {
  const {data, actions} = useAppStore();

  const bodyWeight = bodyWeightKg(data.settings);

  const patchSession = useCallback(
    (sessionId: string, mutate: (session: WorkoutSession) => WorkoutSession) => {
      const current = data.sessions.find(s => s.id === sessionId);
      if (!current) {
        return;
      }
      actions.putSession(mutate(current));
    },
    [data.sessions, actions],
  );

  const startSession = useCallback(
    (dateKey: string): WorkoutSession => {
      const existing = sessionForDate(data, dateKey);
      if (existing && existing.status === 'in_progress') {
        return existing;
      }
      if (existing && existing.status === 'completed') {
        return existing;
      }

      const template = templateForDate(data, dateKey);
      const exercises = template
        ? materialiseSessionExercises({
            template,
            library: data.exercises,
            preferredUnit: data.settings.preferredUnit,
            dayUnit: unitForDate(data, dateKey),
            history: lastKnownPerformance(data),
            targetReps: data.settings.targetRepsMax,
          })
        : [];

      const start = nowIso();
      const session: WorkoutSession = {
        id: createId('ses'),
        date: dateKey,
        templateId: template?.id ?? null,
        templateName: template?.name ?? 'Custom Workout',
        muscleSummary: template?.muscleSummary ? [...template.muscleSummary] : [],
        status: 'in_progress',
        exercises,
        startedAt: start,
        notes: '',
        bodyWeightKg: bodyWeight || undefined,
      };
      actions.putSession(session);
      actions.setMeta({activeSessionId: session.id});
      return session;
    },
    [data, actions, bodyWeight],
  );

  /**
   * Rest days and unplanned sessions still deserve to be logged. Builds a session
   * with no template behind it and seeds it with one ad-hoc exercise.
   */
  const startAdHocSession = useCallback(
    (dateKey: string, exerciseName: string): WorkoutSession => {
      const existing = sessionForDate(data, dateKey);
      if (existing) {
        return existing;
      }
      const session = createEmptySession(dateKey, null, bodyWeight || undefined);
      const name = exerciseName.trim() || 'Custom Exercise';
      session.exercises = [
        {
          id: createId('wex'),
          exerciseId: '',
          name,
          restSeconds: data.settings.defaultRestSeconds,
          weightUnit: data.settings.preferredUnit,
          order: 0,
          notes: '',
          sets: Array.from({length: data.settings.defaultSets}, (_, i) =>
            createSet(0, data.settings.preferredUnit, data.settings.targetRepsMin, i),
          ),
        },
      ];
      actions.putSession(session);
      actions.setMeta({activeSessionId: session.id});
      return session;
    },
    [data, actions, bodyWeight],
  );

  const addExerciseToSession = useCallback(
    (sessionId: string, exercise: Exercise, sets = exercise.defaultSets) => {
      patchSession(sessionId, session => {
        const history = lastKnownPerformance(data);
        const last = history[exercise.id];
        const weight = last?.weight ?? exercise.defaultWeight ?? 0;
        const weightUnit = last?.weightUnit ?? exercise.defaultWeightUnit ?? data.settings.preferredUnit;
        const reps = last?.reps ?? data.settings.targetRepsMax;
        const row: WorkoutExercise = {
          id: createId('wex'),
          exerciseId: exercise.id,
          name: exercise.name,
          muscleGroup: exercise.muscleGroup,
          weightUnit,
          notes: exercise.notes,
          restSeconds: exercise.defaultRestSeconds,
          order: session.exercises.length,
          sets: Array.from({length: sets}, (_, i) => createSet(weight, weightUnit, reps, i)),
        };
        return {...session, exercises: [...session.exercises, row]};
      });
    },
    [patchSession, data],
  );

  const updateSessionExercise = useCallback(
    (
      sessionId: string,
      rowId: string,
      patch: Partial<Omit<WorkoutExercise, 'id'>>,
    ) => {
      patchSession(sessionId, session => ({
        ...session,
        exercises: session.exercises.map(row =>
          row.id === rowId
            ? {
                ...row,
                ...patch,
                sets: patch.sets
                  ? renumber(patch.sets)
                  : row.sets.map((s, index) => ({...s, setNumber: index + 1})),
              }
            : row,
        ),
      }));
    },
    [patchSession],
  );

  const removeSessionExercise = useCallback(
    (sessionId: string, rowId: string) => {
      patchSession(sessionId, session => ({
        ...session,
        exercises: session.exercises
          .filter(row => row.id !== rowId)
          .map((row, index) => ({...row, order: index})),
      }));
    },
    [patchSession],
  );

  const duplicateSessionExercise = useCallback(
    (sessionId: string, rowId: string) => {
      patchSession(sessionId, session => {
        const index = session.exercises.findIndex(row => row.id === rowId);
        if (index < 0) {
          return session;
        }
        const source = session.exercises[index];
        const copy: WorkoutExercise = {
          ...source,
          id: createId('wex'),
          sets: source.sets.map(set => ({...set, id: createId('set'), completed: false})),
        };
        const exercises = [...session.exercises];
        exercises.splice(index + 1, 0, copy);
        return {...session, exercises: exercises.map((row, i) => ({...row, order: i}))};
      });
    },
    [patchSession],
  );

  const moveSessionExercise = useCallback(
    (sessionId: string, rowId: string, direction: -1 | 1) => {
      patchSession(sessionId, session => {
        const index = session.exercises.findIndex(row => row.id === rowId);
        const target = index + direction;
        if (index < 0 || target < 0 || target >= session.exercises.length) {
          return session;
        }
        const exercises = [...session.exercises];
        const [moved] = exercises.splice(index, 1);
        exercises.splice(target, 0, moved);
        return {...session, exercises: exercises.map((row, i) => ({...row, order: i}))};
      });
    },
    [patchSession],
  );

  const addSet = useCallback(
    (sessionId: string, rowId: string) => {
      patchSession(sessionId, session => ({
        ...session,
        exercises: session.exercises.map(row => {
          if (row.id !== rowId) {
            return row;
          }
          const last = row.sets[row.sets.length - 1];
          const template: WorkoutSet = last
            ? {...last, id: createId('set'), completed: false, isFailure: false, rpe: undefined}
            : createSet(
                0,
                // An exercise's own unit wins over the day's, so switching one
                // movement to pounds does not get undone by the next set added.
                row.weightUnit ?? unitForDate(data, session.date),
                data.settings.targetRepsMax,
                row.sets.length,
              );
          return {...row, sets: [...row.sets, template]};
        }),
      }));
    },
    [patchSession, data],
  );

  const updateSet = useCallback(
    (sessionId: string, rowId: string, setId: string, patch: Partial<WorkoutSet>) => {
      patchSession(sessionId, session => ({
        ...session,
        exercises: session.exercises.map(row =>
          row.id === rowId
            ? {
                ...row,
                sets: row.sets.map(set => (set.id === setId ? {...set, ...patch} : set)),
              }
            : row,
        ),
      }));
    },
    [patchSession],
  );

  const removeSet = useCallback(
    (sessionId: string, rowId: string, setId: string) => {
      patchSession(sessionId, session => ({
        ...session,
        exercises: session.exercises.map(row =>
          row.id === rowId
            ? {...row, sets: renumber(row.sets.filter(set => set.id !== setId))}
            : row,
        ),
      }));
    },
    [patchSession],
  );

  const toggleSetComplete = useCallback(
    (sessionId: string, rowId: string, setId: string) => {
      patchSession(sessionId, session => ({
        ...session,
        exercises: session.exercises.map(row =>
          row.id === rowId
            ? {
                ...row,
                sets: row.sets.map(set =>
                  set.id === setId ? {...set, completed: !set.completed} : set,
                ),
              }
            : row,
        ),
      }));
    },
    [patchSession],
  );

  /**
   * Copies the previous performance of this exercise into the current session,
   * replacing whatever set rows exist. This is the single most valuable speed
   * affordance in the app, so it deliberately overwrites rather than appends.
   */
  const usePrevious = useCallback(
    (sessionId: string, rowId: string) => {
      const session = data.sessions.find(s => s.id === sessionId);
      const row = session?.exercises.find(r => r.id === rowId);
      if (!session || !row) {
        return null;
      }
      const previous = previousPerformance(data, row.exerciseId, sessionId);
      if (!previous) {
        return null;
      }
      const sets: WorkoutSet[] = previous.sets.map((set, index) => ({
        ...set,
        id: createId('set'),
        setNumber: index + 1,
        completed: false,
        isFailure: false,
        rpe: undefined,
      }));
      patchSession(sessionId, current => ({
        ...current,
        exercises: current.exercises.map(existing =>
          existing.id === rowId ? {...existing, sets} : existing,
        ),
      }));
      return {date: previous.date, count: sets.length};
    },
    [data, patchSession],
  );

  /** Replaces this row's sets with a single prefilled "next set" row. */
  const addSetFromPrevious = useCallback(
    (sessionId: string, rowId: string) => {
      const session = data.sessions.find(s => s.id === sessionId);
      const row = session?.exercises.find(r => r.id === rowId);
      if (!row) {
        return;
      }
      const previous = previousPerformance(data, row.exerciseId, sessionId);
      const lastCompleted = previous?.sets[previous.sets.length - 1];
      patchSession(sessionId, current => ({
        ...current,
        exercises: current.exercises.map(existing => {
          if (existing.id !== rowId) {
            return existing;
          }
          const previousRow = existing.sets[existing.sets.length - 1];
          const template: WorkoutSet = previousRow
            ? {...previousRow, id: createId('set'), completed: false, isFailure: false, rpe: undefined}
            : createSet(
                lastCompleted?.weight ?? 0,
                lastCompleted?.weightUnit ?? unitForDate(data, session?.date ?? todayKey()),
                lastCompleted?.reps ?? data.settings.targetRepsMax,
                existing.sets.length,
              );
          return {...existing, sets: [...existing.sets, template]};
        }),
      }));
    },
    [data, patchSession],
  );

  const finishSession = useCallback(
    (sessionId: string) => {
      const session = data.sessions.find(s => s.id === sessionId);
      if (!session) {
        return null;
      }
      const completedAt = nowIso();
      const startedAt = session.startedAt ?? completedAt;
      const durationSeconds = Math.max(
        0,
        Math.round(
          (new Date(completedAt).getTime() - new Date(startedAt).getTime()) / 1000,
        ),
      );
      const finished: WorkoutSession = {
        ...session,
        status: 'completed',
        completedAt,
        durationSeconds,
      };
      actions.putSession(finished);
      if (data.meta.activeSessionId === sessionId) {
        actions.setMeta({activeSessionId: null});
      }
      return finished;
    },
    [data.sessions, data.meta.activeSessionId, actions],
  );

  const discardSession = useCallback(
    (sessionId: string) => {
      actions.removeSession(sessionId);
      if (data.meta.activeSessionId === sessionId) {
        actions.setMeta({activeSessionId: null});
      }
    },
    [actions, data.meta.activeSessionId],
  );

  const setSessionNotes = useCallback(
    (sessionId: string, notes: string) => {
      patchSession(sessionId, session => ({...session, notes}));
    },
    [patchSession],
  );

  const applyTemplateToSession = useCallback(
    (sessionId: string, template: WorkoutTemplate, replace: boolean) => {
      const sessionDate =
        data.sessions.find(s => s.id === sessionId)?.date ?? todayKey();
      const fresh = materialiseSessionExercises({
        template,
        library: data.exercises,
        preferredUnit: data.settings.preferredUnit,
        dayUnit: unitForDate(data, sessionDate),
        history: lastKnownPerformance(data),
        targetReps: data.settings.targetRepsMax,
      });
      patchSession(sessionId, session => ({
        ...session,
        templateId: template.id,
        templateName: template.name,
        muscleSummary: [...template.muscleSummary],
        exercises: replace ? fresh : [...session.exercises, ...fresh],
      }));
    },
    [data, patchSession],
  );

  /**
   * Pin a unit to one training date.
   *
   * Only the day is touched: history, other days and the app-wide default are
   * left alone, so switching gyms for one afternoon cannot quietly rewrite what
   * was lifted last month.
   */
  const setUnitForDate = useCallback(
    (dateKey: string, unit: WeightUnit) => {
      actions.setMeta({
        unitByDate: {...(data.meta.unitByDate ?? {}), [dateKey]: unit},
      });
    },
    [actions, data.meta.unitByDate],
  );

  const clearUnitForDate = useCallback(
    (dateKey: string) => {
      const next = {...(data.meta.unitByDate ?? {})};
      delete next[dateKey];
      actions.setMeta({unitByDate: next});
    },
    [actions, data.meta.unitByDate],
  );

  /**
   * Rewrite every set already logged in this session into `unit`, converting the
   * numbers. Opt-in and explicit: nothing is ever converted behind the user's
   * back, and already-finished sessions are left immutable (§36).
   */
  const convertSessionUnits = useCallback(
    (sessionId: string, unit: WeightUnit) => {
      patchSession(sessionId, session => ({
        ...session,
        exercises: session.exercises.map(row => ({
          ...row,
          sets: row.sets.map(set =>
            set.weightUnit === unit
              ? set
              : {...set, weight: convert(set.weight, set.weightUnit, unit), weightUnit: unit},
          ),
        })),
      }));
    },
    [patchSession],
  );

  return useMemo(
    () => ({
      startSession,
      startAdHocSession,
      addExerciseToSession,
      updateSessionExercise,
      removeSessionExercise,
      duplicateSessionExercise,
      moveSessionExercise,
      addSet,
      updateSet,
      removeSet,
      toggleSetComplete,
      usePrevious,
      addSetFromPrevious,
      finishSession,
      discardSession,
      setSessionNotes,
      applyTemplateToSession,
      setUnitForDate,
      clearUnitForDate,
      convertSessionUnits,
    }),
    [
      startSession,
      startAdHocSession,
      addExerciseToSession,
      updateSessionExercise,
      removeSessionExercise,
      duplicateSessionExercise,
      moveSessionExercise,
      addSet,
      updateSet,
      removeSet,
      toggleSetComplete,
      usePrevious,
      addSetFromPrevious,
      finishSession,
      discardSession,
      setSessionNotes,
      applyTemplateToSession,
      setUnitForDate,
      clearUnitForDate,
      convertSessionUnits,
    ],
  );
}

function renumber(sets: WorkoutSet[]): WorkoutSet[] {
  return sets.map((set, index) => ({...set, setNumber: index + 1}));
}

/** Converts a stored weight into the unit the user is currently logging in. */
export function displayWeight(
  weight: number,
  from: WeightUnit,
  to: WeightUnit,
): number {
  if (from === to) {
    return weight;
  }
  const kg = toKg(weight, from);
  return to === 'kg' ? kg : kg / 0.45359237;
}

export function completedCount(sets: WorkoutSet[]): number {
  return sets.filter(isCompletedSet).length;
}
