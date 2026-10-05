import {AppData, SCHEMA_VERSION} from '../types/workout';
import {createInitialData} from './storage';
import {nativeBackup} from '../native';

const FORMAT = 'gym-tracker-backup';
const FORMAT_VERSION = 1;

export type BackupEnvelope = {
  format: typeof FORMAT;
  formatVersion: number;
  exportedAt: string;
  schemaVersion: number;
  data: AppData;
};

export function buildEnvelope(data: AppData): BackupEnvelope {
  return {
    format: FORMAT,
    formatVersion: FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    schemaVersion: SCHEMA_VERSION,
    data,
  };
}

/**
 * Serialises everything and hands the file to the system share sheet, so the user
 * controls where it lands (Files, Drive, e-mail…) and the app never needs network
 * access of its own.
 */
export async function exportBackup(data: AppData): Promise<string> {
  const json = JSON.stringify(buildEnvelope(data), null, 2);
  const name = `gym-tracker-${data.sessions.length}-workouts-${new Date()
    .toISOString()
    .slice(0, 10)}.json`;
  if (!nativeBackup.isAvailable()) {
    throw new Error('File export is only available in the Android app');
  }
  const file = await nativeBackup.write(name, json);
  const shared = await nativeBackup.share(name);
  return shared
    ? `Backup ready · ${file.size < 1024 ? `${file.size} B` : `${Math.round(file.size / 1024)} kB`}`
    : 'Backup written to the app folder';
}

export type ImportResult =
  | {status: 'cancelled'}
  | {status: 'invalid'; reason: string}
  | {status: 'loaded'; data: AppData; counts: Counts};

export type Counts = {
  sessions: number;
  templates: number;
  exercises: number;
  schedule: number;
};

/**
 * Reads a backup chosen through the system document picker and validates it
 * before anything is written. Returns the candidate data; the caller decides when
 * to apply it, so a failed import can never leave a half-replaced store.
 */
export async function importBackup(): Promise<ImportResult> {
  if (!nativeBackup.isAvailable()) {
    return {status: 'invalid', reason: 'File import is only available in the Android app'};
  }
  const picked = await nativeBackup.pick();
  if (!picked) {
    return {status: 'cancelled'};
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(picked.contents);
  } catch {
    return {status: 'invalid', reason: `${picked.name} is not valid JSON.`};
  }
  return validate(parsed);
}

export function validate(parsed: unknown): ImportResult {
  if (typeof parsed !== 'object' || parsed === null) {
    return {status: 'invalid', reason: 'The file does not contain a backup.'};
  }
  const envelope = parsed as Partial<BackupEnvelope>;
  if (envelope.format !== FORMAT) {
    return {status: 'invalid', reason: 'This is not a werk backup.'};
  }
  if (typeof envelope.formatVersion !== 'number' || envelope.formatVersion > FORMAT_VERSION) {
    return {
      status: 'invalid',
      reason: 'This backup was made by a newer version of the app.',
    };
  }
  const data = envelope.data as Partial<AppData> | undefined;
  const reason = findProblem(data);
  if (reason) {
    return {status: 'invalid', reason};
  }
  const complete = migrate(data as AppData);
  return {
    status: 'loaded',
    data: complete,
    counts: {
      sessions: complete.sessions.length,
      templates: complete.templates.length,
      exercises: complete.exercises.length,
      schedule: Object.keys(complete.scheduleOverrides).length,
    },
  };
}

function findProblem(data: Partial<AppData> | undefined): string | null {
  if (!data) {
    return 'The backup has no data section.';
  }
  if (!Array.isArray(data.sessions) || !Array.isArray(data.templates) || !Array.isArray(data.exercises)) {
    return 'The backup is missing part of its contents.';
  }
  for (const session of data.sessions) {
    if (
      typeof session?.id !== 'string' ||
      typeof session?.date !== 'string' ||
      !Array.isArray(session?.exercises)
    ) {
      return 'The backup contains a workout it cannot read.';
    }
  }
  return null;
}

/**
 * Fills in anything a hand-edited or older file is missing by merging onto the
 * starter data, so an import can never produce a store the app cannot boot with.
 */
function migrate(data: AppData): AppData {
  const seeds = createInitialData();
  return {
    meta: {...seeds.meta, ...data.meta},
    settings: {...seeds.settings, ...data.settings},
    exercises: data.exercises.length > 0 ? data.exercises : seeds.exercises,
    templates: data.templates.length > 0 ? data.templates : seeds.templates,
    schedule: {...seeds.schedule, ...data.schedule},
    scheduleOverrides: data.scheduleOverrides ?? {},
    sessions: data.sessions,
  };
}
