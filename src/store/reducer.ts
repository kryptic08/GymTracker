import {
  AppData,
  Exercise,
  Meta,
  RestTimerState,
  Schedule,
  ScheduleOverrides,
  ScheduleValue,
  Settings,
  TemplateExercise,
  WeightUnit,
  WorkoutExercise,
  WorkoutSession,
  WorkoutSet,
  WorkoutTemplate,
  WeekdayKey,
} from '../types/workout';
import {createId, nowIso} from '../utils/id';
import {convert as convertWeight} from '../utils/weightUtils';

export type Slice =
  | 'meta'
  | 'settings'
  | 'exercises'
  | 'templates'
  | 'schedule'
  | 'overrides'
  | 'sessions';

export type Dirty = Partial<Record<Slice, boolean>>;

export type State = {
  data: AppData;
  hydrated: boolean;
  dirty: Dirty;
};

export type Action =
  | {type: 'hydrate'; data: AppData}
  | {type: 'cleaned'; slices: Slice[]}
  | {type: 'settings/update'; patch: Partial<Settings>}
  | {type: 'exercises/upsert'; exercise: Exercise}
  | {type: 'exercises/remove'; id: string}
  | {type: 'templates/upsert'; template: WorkoutTemplate}
  | {type: 'templates/remove'; id: string}
  | {type: 'schedule/set'; weekday: WeekdayKey; value: ScheduleValue}
  | {type: 'overrides/set'; dateKey: string; value: ScheduleValue}
  | {type: 'overrides/clear'; dateKey: string}
  | {type: 'sessions/put'; session: WorkoutSession}
  | {type: 'sessions/remove'; id: string}
  | {type: 'meta/set'; patch: Partial<Meta>};

/** Marks the slices an action touched so only those get written to disk. */
function touch(state: State, ...slices: Slice[]): Dirty {
  const dirty: Dirty = {...state.dirty};
  for (const slice of slices) {
    dirty[slice] = true;
  }
  return dirty;
}

export function reducer(state: State, action: Action): State {
  const {data} = state;

  switch (action.type) {
    case 'hydrate':
      return {data: action.data, hydrated: true, dirty: {}};

    case 'cleaned': {
      const dirty: Dirty = {...state.dirty};
      for (const slice of action.slices) {
        delete dirty[slice];
      }
      return {...state, dirty};
    }

    case 'settings/update':
      return {
        ...state,
        data: {...data, settings: {...data.settings, ...action.patch}},
        dirty: touch(state, 'settings'),
      };

    case 'exercises/upsert': {
      const index = data.exercises.findIndex(e => e.id === action.exercise.id);
      const exercises = [...data.exercises];
      if (index >= 0) {
        exercises[index] = action.exercise;
      } else {
        exercises.push(action.exercise);
      }
      return {...state, data: {...data, exercises}, dirty: touch(state, 'exercises')};
    }

    case 'exercises/remove':
      return {
        ...state,
        data: {
          ...data,
          exercises: data.exercises.filter(e => e.id !== action.id),
          // Templates reference exercises by id; drop dangling rows so the
          // template editor never has to render a placeholder.
          templates: data.templates.map(t => ({
            ...t,
            exercises: t.exercises.filter(row => row.exerciseId !== action.id),
          })),
        },
        dirty: touch(state, 'exercises', 'templates'),
      };

    case 'templates/upsert': {
      const index = data.templates.findIndex(t => t.id === action.template.id);
      const templates = [...data.templates];
      if (index >= 0) {
        templates[index] = action.template;
      } else {
        templates.push(action.template);
      }
      return {...state, data: {...data, templates}, dirty: touch(state, 'templates')};
    }

    case 'templates/remove': {
      const schedule: Schedule = {...data.schedule};
      for (const key of Object.keys(schedule) as unknown as WeekdayKey[]) {
        if (schedule[key] === action.id) {
          schedule[key] = null;
        }
      }
      const overrides: ScheduleOverrides = {};
      for (const [dateKey, value] of Object.entries(data.scheduleOverrides)) {
        if (value !== action.id) {
          overrides[dateKey] = value;
        }
      }
      return {
        ...state,
        data: {
            ...data,
            templates: data.templates.filter(t => t.id !== action.id),
            schedule,
            scheduleOverrides: overrides,
          },
        dirty: touch(state, 'templates', 'schedule', 'overrides'),
      };
    }

    case 'schedule/set':
      // Per-date overrides are deliberately left untouched: a date the user
      // pinned as "legs only" must survive an unrelated edit to the weekly plan.
      return {
        ...state,
        data: {
          ...data,
          schedule: {...data.schedule, [action.weekday]: action.value},
        },
        dirty: touch(state, 'schedule'),
      };

    case 'overrides/set': {
      const scheduleOverrides = {...data.scheduleOverrides, [action.dateKey]: action.value};
      const weekday = weekdayOfKey(action.dateKey);
      const schedule: Schedule = {...data.schedule};
      if (schedule[weekday] === action.value) {
        // Matching the weekly default again: drop the override so the day
        // follows the schedule from now on.
        delete scheduleOverrides[action.dateKey];
      }
      return {
        ...state,
        data: {...data, scheduleOverrides, schedule},
        dirty: touch(state, 'overrides', 'schedule'),
      };
    }

    case 'overrides/clear': {
      const scheduleOverrides = {...data.scheduleOverrides};
      delete scheduleOverrides[action.dateKey];
      return {...state, data: {...data, scheduleOverrides}, dirty: touch(state, 'overrides')};
    }

    case 'sessions/put': {
      const index = data.sessions.findIndex(s => s.id === action.session.id);
      const sessions = [...data.sessions];
      if (index >= 0) {
        sessions[index] = action.session;
      } else {
        sessions.push(action.session);
      }
      return {...state, data: {...data, sessions}, dirty: touch(state, 'sessions')};
    }

    case 'sessions/remove': {
      const sessions = data.sessions.filter(s => s.id !== action.id);
      const meta: Meta =
        data.meta.activeSessionId === action.id
          ? {...data.meta, activeSessionId: null}
          : data.meta;
      return {
        ...state,
        data: {...data, sessions, meta},
        dirty: touch(state, 'sessions', 'meta'),
      };
    }

    case 'meta/set':
      return {
        ...state,
        data: {...data, meta: {...data.meta, ...action.patch}},
        dirty: touch(state, 'meta'),
      };

    default:
      return state;
  }
}


function weekdayOfKey(dateKey: string): WeekdayKey {
  return new Date(
    Number(dateKey.slice(0, 4)),
    Number(dateKey.slice(5, 7)) - 1,
    Number(dateKey.slice(8, 10)),
  ).getDay() as WeekdayKey;
}

/* ------------------------------------------------------------------ *
 * Session construction
 * ------------------------------------------------------------------ */

export type MaterialiseInput = {
  template: WorkoutTemplate;
  library: Exercise[];
  preferredUnit: WeightUnit;
  /**
   * Unit pinned to the training date, when the day has its own override.
   * When present it wins over history and template defaults, and the carried-over
   * weight is converted into it so the first set is already correct.
   */
  dayUnit?: WeightUnit;
  /** Last recorded weight/reps per exercise id, keyed by exercise id. */
  history: Record<string, {weight: number; weightUnit: WeightUnit; reps: number} | undefined>;
  targetReps: number;
};

/**
 * Turns a template into a session. This is the only place template data is read,
 * and the result is a deep snapshot: later template edits cannot reach into a
 * session that already exists (§36).
 */
export function materialiseSessionExercises({
  template,
  library,
  preferredUnit,
  dayUnit,
  history,
  targetReps,
}: MaterialiseInput): WorkoutExercise[] {
  const byId = new Map(library.map(e => [e.id, e]));
  return [...template.exercises]
    .sort((a, b) => a.order - b.order)
    .map((row: TemplateExercise, index) => {
      const exercise = byId.get(row.exerciseId);
      const last = history[row.exerciseId];
      const sourceWeight = last?.weight ?? row.defaultWeight ?? exercise?.defaultWeight ?? 0;
      const sourceUnit =
        last?.weightUnit ?? row.defaultWeightUnit ?? exercise?.defaultWeightUnit ?? preferredUnit;
      const weightUnit = dayUnit ?? sourceUnit;
      const weight = dayUnit ? convertWeight(sourceWeight, sourceUnit, dayUnit) : sourceWeight;
      const reps = last?.reps ?? targetReps;
      const restSeconds = row.restSeconds || exercise?.defaultRestSeconds || 180;
      return {
        id: createId('wex'),
        exerciseId: row.exerciseId,
        name: exercise?.name ?? 'Removed exercise',
        muscleGroup: exercise?.muscleGroup,
        weightUnit,
        notes: exercise?.notes,
        restSeconds,
        order: index,
        sets: Array.from({length: row.sets}, (_, i) => createSet(weight, weightUnit, reps, i)),
      };
    });
}

export function createSet(
  weight: number,
  weightUnit: WeightUnit,
  reps: number,
  index: number,
  overrides: Partial<WorkoutSet> = {},
): WorkoutSet {
  return {
    id: createId('set'),
    setNumber: index + 1,
    weight,
    weightUnit,
    reps,
    completed: false,
    ...overrides,
  };
}

export function createEmptySession(
  dateKey: string,
  template: WorkoutTemplate | null,
  bodyWeightKg: number | undefined,
): WorkoutSession {
  const start = nowIso();
  return {
    id: createId('ses'),
    date: dateKey,
    templateId: template?.id ?? null,
    templateName: template?.name ?? 'Custom Workout',
    muscleSummary: template?.muscleSummary ? [...template.muscleSummary] : [],
    status: 'in_progress',
    exercises: [],
    startedAt: start,
    notes: '',
    bodyWeightKg,
  };
}

export function emptyRestTimer(): RestTimerState {
  return {status: 'idle', durationSeconds: 0};
}
