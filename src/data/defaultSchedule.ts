import {Schedule, ScheduleValue, Settings, WeekdayKey} from '../types/workout';
import {DEFAULT_TEMPLATE_IDS} from './defaultTemplates';

/**
 * §11 starter week. `null` is a rest day. Nothing here is special-cased later in
 * the app: the calendar, Home card and workout screen all read whatever is in
 * this map, so editing a day in Settings changes the app immediately.
 */
export function createDefaultSchedule(): Schedule {
  return {
    0: DEFAULT_TEMPLATE_IDS.push, // Sunday
    1: DEFAULT_TEMPLATE_IDS.pull, // Monday
    2: DEFAULT_TEMPLATE_IDS.legs, // Tuesday
    3: null, // Wednesday
    4: DEFAULT_TEMPLATE_IDS.upper, // Thursday
    5: DEFAULT_TEMPLATE_IDS.lower, // Friday
    6: null, // Saturday
  };
}

export const DEFAULT_TRAINING_RULES = [
  'Go heavy with a goal of approximately 6-8 reps.',
  '',
  'If you can perform around 12 reps or more with the current weight, consider increasing the weight.',
  '',
  'Default: 2 sets to failure OR 3 sets with a goal of approximately 12 reps.',
  '',
  'Compound exercises: 2-3 minute rest.',
  'Arm-focused exercises: approximately 2 minute rest.',
  'Core: approximately 1.5 minute rest.',
].join('\n');

export function createDefaultSettings(): Settings {
  return {
    themeMode: 'dark',
    dynamicColor: true,
    preferredUnit: 'kg',
    profileName: '',

    bodyWeight: undefined,
    bodyWeightUnit: 'kg',
    age: undefined,
    sex: undefined,

    defaultSets: 3,
    targetRepsMin: 6,
    targetRepsMax: 8,
    defaultRestSeconds: 180,
    trainingRules: DEFAULT_TRAINING_RULES,

    autoStartRest: true,
    soundEnabled: true,
    vibrateEnabled: true,
    notificationEnabled: true,
    countdownWarningSeconds: 10,
  };
}

export function scheduleValueFor(
  schedule: Schedule,
  overrides: Record<string, ScheduleValue>,
  dateKey: string,
): {value: ScheduleValue; isOverride: boolean} {
  if (Object.prototype.hasOwnProperty.call(overrides, dateKey)) {
    return {value: overrides[dateKey], isOverride: true};
  }
  const weekday = new Date(
    Number(dateKey.slice(0, 4)),
    Number(dateKey.slice(5, 7)) - 1,
    Number(dateKey.slice(8, 10)),
  ).getDay() as WeekdayKey;
  return {value: schedule[weekday], isOverride: false};
}
