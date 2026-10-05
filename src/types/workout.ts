/**
 * Core domain model.
 *
 * Design rule that shapes everything below: a `WorkoutSession` is a *snapshot*.
 * Once a session exists it carries its own copy of exercise names, muscle groups,
 * rest targets and set defaults, so editing a template or an exercise later can
 * never rewrite history. Templates are just a starting point, never a live link.
 */

export type WeightUnit = 'kg' | 'lb';

export type WorkoutStatus = 'not_started' | 'in_progress' | 'completed';

export type ThemeMode = 'system' | 'light' | 'dark';

export type Sex = 'male' | 'female' | 'other';

export type Roster = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** 0 = Sunday … 6 = Saturday, matching `Date#getDay`. */
export type WeekdayKey = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const WEEKDAY_KEYS: readonly WeekdayKey[] = [0, 1, 2, 3, 4, 5, 6];

/** Library entry. The user owns this; it is reusable across any template. */
export type Exercise = {
  id: string;
  name: string;
  muscleGroup?: string;
  defaultSets: number;
  defaultRestSeconds: number;
  defaultWeight?: number;
  defaultWeightUnit?: WeightUnit;
  notes?: string;
  createdAt: string;
  updatedAt: string;
};

/** One logged attempt. Fully independent from its siblings. */
export type WorkoutSet = {
  id: string;
  setNumber: number;
  weight: number;
  weightUnit: WeightUnit;
  reps: number;
  completed: boolean;
  /** Rest actually taken before this set, seconds. */
  restSeconds?: number;
  /** Reps target was not met. */
  isFailure?: boolean;
  /** Rate of perceived exertion, 1–10. */
  rpe?: number;
};

/** Exercise as it appears inside one session (snapshot, see file header). */
export type WorkoutExercise = {
  id: string;
  exerciseId: string;
  name: string;
  muscleGroup?: string;
  notes?: string;
  restSeconds: number;
  /**
   * Unit this exercise is logged in. It can differ from the day's unit and from
   * the app default, because a gym's plates do not change between visits.
   */
  weightUnit: WeightUnit;
  order: number;
  sets: WorkoutSet[];
};

export type WorkoutSession = {
  id: string;
  /** Local calendar day, `YYYY-MM-DD`. Never a UTC timestamp. */
  date: string;
  /** Template this came from, or null for a session built ad hoc. */
  templateId: string | null;
  /** Snapshot of the template name at start time. */
  templateName: string;
  /** Snapshot of the muscle-group line, e.g. ['Chest','Shoulders']. */
  muscleSummary: string[];
  status: WorkoutStatus;
  exercises: WorkoutExercise[];
  startedAt?: string;
  completedAt?: string;
  durationSeconds?: number;
  notes?: string;
  /** Body weight used for the calorie estimate of this session. */
  bodyWeightKg?: number;
};

export type TemplateExercise = {
  id: string;
  exerciseId: string;
  sets: number;
  restSeconds: number;
  defaultWeight?: number;
  defaultWeightUnit?: WeightUnit;
  order: number;
};

export type WorkoutTemplate = {
  id: string;
  name: string;
  /** Shown under the template name on cards. */
  muscleSummary: string[];
  exercises: TemplateExercise[];
  createdAt: string;
  updatedAt: string;
};

/** `templateId | null`. `null` means a rest day. */
export type ScheduleValue = string | null;

export type Schedule = Record<WeekdayKey, ScheduleValue>;

/** Per-date deviation from the weekly schedule. Absent key = follow schedule. */
export type ScheduleOverrides = Record<string, ScheduleValue>;

export type Settings = {
  themeMode: ThemeMode;
  dynamicColor: boolean;
  preferredUnit: WeightUnit;
  /** Shown in the Home greeting and on the workout summary. */
  profileName: string;

  bodyWeight?: number;
  bodyWeightUnit: WeightUnit;
  age?: number;
  sex?: Sex;

  defaultSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  defaultRestSeconds: number;
  /** Free-form user notes, fully editable. */
  trainingRules: string;

  autoStartRest: boolean;
  soundEnabled: boolean;
  vibrateEnabled: boolean;
  notificationEnabled: boolean;
  countdownWarningSeconds: number;
};

export type RestTimerStatus = 'idle' | 'running' | 'paused' | 'finished';

/**
 * Persisted so a rest interval survives process death. While `running` the
 * authoritative value is `endsAt` (epoch ms) — remaining time is always derived
 * from the wall clock, never from accumulated ticks.
 */
export type RestTimerState = {
  status: RestTimerStatus;
  durationSeconds: number;
  endsAt?: number;
  pausedRemainingSeconds?: number;
  label?: string;
};

/**
 * Unit used on a given training day, keyed by date (`2026-09-27`).
 *
 * A lifter who trains somewhere with plates in pounds and somewhere else with
 * kilos should not have to change an app-wide setting mid-week, so the unit is a
 * property of the day. Absent key = fall back to `settings.preferredUnit`.
 */
export type UnitByDate = Record<string, WeightUnit>;

export type Meta = {
  schemaVersion: number;
  seeded: boolean;
  activeSessionId: string | null;
  lastRestTimer: RestTimerState;
  unitByDate: UnitByDate;
};

export type AppData = {
  meta: Meta;
  settings: Settings;
  exercises: Exercise[];
  templates: WorkoutTemplate[];
  schedule: Schedule;
  scheduleOverrides: ScheduleOverrides;
  sessions: WorkoutSession[];
};

export const SCHEMA_VERSION = 2;
