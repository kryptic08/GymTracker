import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  AppData,
  Exercise,
  Meta,
  Schedule,
  ScheduleOverrides,
  ScheduleValue,
  Settings,
  WorkoutSession,
  WorkoutTemplate,
} from '../types/workout';
import {SCHEMA_VERSION} from '../types/workout';
import {createDefaultExercises} from '../data/defaultExercises';
import {createDefaultSchedule, createDefaultSettings} from '../data/defaultSchedule';
import {createDefaultTemplates} from '../data/defaultTemplates';

/**
 * Storage layout
 * ──────────────
 * One key per collection. The alternative — a single monolithic JSON blob —
 * would mean rewriting the entire workout history on every set tap, which is
 * exactly the hot path of this app. Splitting it keeps an individual set write
 * to a few hundred bytes.
 *
 * `gymtracker:backup` is *not* a data key: it only records the last export so
 * the Settings screen can offer "restore last backup file".
 */
const K = {
  meta: 'gymtracker:v1:meta',
  settings: 'gymtracker:v1:settings',
  exercises: 'gymtracker:v1:exercises',
  templates: 'gymtracker:v1:templates',
  schedule: 'gymtracker:v1:schedule',
  overrides: 'gymtracker:v1:overrides',
  sessions: 'gymtracker:v1:sessions',
  lastBackup: 'gymtracker:v1:lastBackup',
} as const;

export const STORAGE_KEYS = K;

export const LAST_BACKUP_KEY = K.lastBackup;

export function createInitialData(): AppData {
  return {
    meta: {
      schemaVersion: SCHEMA_VERSION,
      seeded: true,
      activeSessionId: null,
      lastRestTimer: {status: 'idle', durationSeconds: 0},
      unitByDate: {},
    },
    settings: createDefaultSettings(),
    exercises: createDefaultExercises(),
    templates: createDefaultTemplates(),
    schedule: createDefaultSchedule(),
    scheduleOverrides: {},
    sessions: [],
  };
}

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw == null) {
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    // A corrupt slice must never brick the app; fall back to the seed value and
    // let the next write repair it.
    return fallback;
  }
}

async function writeJson(key: string, value: unknown): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export const storage = {
  async loadMeta(): Promise<Meta> {
    return readJson<Meta>(K.meta, createInitialData().meta);
  },
  saveMeta: (v: Meta) => writeJson(K.meta, v),

  async loadSettings(): Promise<Settings> {
    return readJson<Settings>(K.settings, createDefaultSettings());
  },
  saveSettings: (v: Settings) => writeJson(K.settings, v),

  async loadExercises(): Promise<Exercise[]> {
    return readJson<Exercise[]>(K.exercises, createDefaultExercises());
  },
  saveExercises: (v: Exercise[]) => writeJson(K.exercises, v),

  async loadTemplates(): Promise<WorkoutTemplate[]> {
    return readJson<WorkoutTemplate[]>(K.templates, createDefaultTemplates());
  },
  saveTemplates: (v: WorkoutTemplate[]) => writeJson(K.templates, v),

  async loadSchedule(): Promise<Schedule> {
    return readJson<Schedule>(K.schedule, createDefaultSchedule());
  },
  saveSchedule: (v: Schedule) => writeJson(K.schedule, v),

  async loadOverrides(): Promise<ScheduleOverrides> {
    return readJson<ScheduleOverrides>(K.overrides, {});
  },
  saveOverrides: (v: ScheduleOverrides) => writeJson(K.overrides, v),

  async loadSessions(): Promise<WorkoutSession[]> {
    return readJson<WorkoutSession[]>(K.sessions, []);
  },
  saveSessions: (v: WorkoutSession[]) => writeJson(K.sessions, v),

  async loadAll(): Promise<AppData> {
    const fresh = createInitialData();
    const [meta, settings, exercises, templates, schedule, overrides, sessions] =
      await Promise.all([
        storage.loadMeta(),
        storage.loadSettings(),
        storage.loadExercises(),
        storage.loadTemplates(),
        storage.loadSchedule(),
        storage.loadOverrides(),
        storage.loadSessions(),
      ]);
    return {
      meta: {...fresh.meta, ...meta},
      settings: {...fresh.settings, ...settings},
      exercises,
      templates,
      schedule: {...fresh.schedule, ...schedule},
      scheduleOverrides: overrides,
      sessions,
    };
  },

  async clearAll(): Promise<void> {
    await AsyncStorage.multiRemove([
      K.meta,
      K.settings,
      K.exercises,
      K.templates,
      K.schedule,
      K.overrides,
      K.sessions,
    ]);
  },

  async getLastBackup(): Promise<{uri: string; createdAt: string; label: string} | null> {
    return readJson(K.lastBackup, null as never);
  },
  saveLastBackup: (v: {uri: string; createdAt: string; label: string}) =>
    writeJson(K.lastBackup, v),
};

/** Merges freshly loaded values over the defaults, dropping unknown keys. */
export function normaliseSchedule(value: Partial<Schedule>): Schedule {
  const base = createDefaultSchedule();
  const out = {...base};
  for (const key of [0, 1, 2, 3, 4, 5, 6] as const) {
    if (key in value) {
      out[key] = (value[key] as ScheduleValue) ?? null;
    }
  }
  return out;
}
