import {Exercise, WeightUnit} from '../types/workout';

/**
 * Rest targets by exercise category (§23). Individual exercises and every
 * template row can override these; the values here are only the starting point.
 */
export const REST_COMPOUND = 180;
export const REST_ARMS = 120;
export const REST_CORE = 90;

type Category = 'compound' | 'arms' | 'core';

const REST_BY_CATEGORY: Record<Category, number> = {
  compound: REST_COMPOUND,
  arms: REST_ARMS,
  core: REST_CORE,
};

type Seed = {
  id: string;
  name: string;
  muscleGroup: string;
  sets: number;
  category: Category;
  weight?: number;
  unit?: WeightUnit;
};

/**
 * One row per distinct movement. Templates reference these by id, so a movement
 * used by three programs is stored once and stays in sync everywhere.
 */
const SEED: Seed[] = [
  // ── Push ────────────────────────────────────────────────────────────────
  {id: 'ex_incline_press', name: 'Incline Press', muscleGroup: 'Chest', sets: 3, category: 'compound', weight: 35, unit: 'kg'},
  {id: 'ex_flat_db_press', name: 'Flat DB Press', muscleGroup: 'Chest', sets: 3, category: 'compound'},
  {id: 'ex_cable_press', name: 'Cable Press', muscleGroup: 'Lower Chest', sets: 3, category: 'arms'},
  {id: 'ex_pec_deck_fly', name: 'Pec Deck Fly', muscleGroup: 'Chest', sets: 3, category: 'arms'},
  {id: 'ex_shoulder_press', name: 'Shoulder Press', muscleGroup: 'Front Delt', sets: 3, category: 'compound'},
  {id: 'ex_single_arm_tricep', name: 'Single Arm Tricep Extension', muscleGroup: 'Tricep', sets: 3, category: 'arms'},
  {id: 'ex_tricep_pushdown', name: 'Tricep Cable Pushdown', muscleGroup: 'Tricep', sets: 3, category: 'arms'},
  {id: 'ex_lateral_raise', name: 'DB / Cable Lateral Raise', muscleGroup: 'Side Delt', sets: 3, category: 'arms'},
  {id: 'ex_face_pulls', name: 'Face Pulls', muscleGroup: 'Rear Delt', sets: 3, category: 'arms', weight: 100},

  // ── Pull ────────────────────────────────────────────────────────────────
  {id: 'ex_lat_pulldown', name: 'Lat Pulldowns', muscleGroup: 'Back', sets: 3, category: 'compound', weight: 45, unit: 'kg'},
  {id: 'ex_seated_cable_row', name: 'Seated Cable Row', muscleGroup: 'Back Lower', sets: 3, category: 'compound', weight: 45, unit: 'kg'},
  {id: 'ex_upper_back_row', name: 'Upper Back Cable Row / T-Bar Row', muscleGroup: 'Upper Back', sets: 3, category: 'compound', weight: 15, unit: 'kg'},
  {id: 'ex_lat_pulldown_bar', name: 'Lat Pulldown with Bar', muscleGroup: 'Back', sets: 3, category: 'compound', weight: 40, unit: 'kg'},
  {id: 'ex_db_shrugs', name: 'DB Shrugs', muscleGroup: 'Traps', sets: 3, category: 'compound', weight: 50, unit: 'lb'},
  {id: 'ex_preacher_curl', name: 'Preacher Curl / Incline Curl', muscleGroup: 'Bicep', sets: 3, category: 'arms', weight: 20},
  {id: 'ex_hammer_curl', name: 'Hammer Curl / Reverse Curl', muscleGroup: 'Bicep & Forearm', sets: 3, category: 'arms', weight: 15},
  {id: 'ex_wrist_curl', name: 'Sam Sulek Wrist Curl / Seated Wrist Curl', muscleGroup: 'Forearms', sets: 3, category: 'arms'},

  // ── Upper-only ──────────────────────────────────────────────────────────
  {id: 'ex_incline_db_press', name: 'Incline DB Press', muscleGroup: 'Upper Chest', sets: 2, category: 'compound', weight: 30, unit: 'lb'},
  {id: 'ex_db_press', name: 'DB Press', muscleGroup: 'Shoulders', sets: 2, category: 'compound', weight: 25, unit: 'lb'},
  {id: 'ex_reverse_pec_deck', name: 'Reverse Pec Deck', muscleGroup: 'Rear Delt', sets: 3, category: 'arms', weight: 80},

  // ── Legs / Lower ────────────────────────────────────────────────────────
  {id: 'ex_leg_extension', name: 'Leg Extension', muscleGroup: 'Quads', sets: 3, category: 'compound'},
  {id: 'ex_hack_squat', name: 'Hack Squat / Squat Variation', muscleGroup: 'Quads', sets: 3, category: 'compound'},
  {id: 'ex_leg_press', name: 'Leg Press', muscleGroup: 'Quads', sets: 3, category: 'compound'},
  {id: 'ex_leg_curl', name: 'Leg Curl', muscleGroup: 'Hamstrings', sets: 3, category: 'compound'},
  {id: 'ex_deadlift', name: 'Deadlift', muscleGroup: 'Posterior Chain', sets: 3, category: 'compound'},
  {id: 'ex_abductor', name: 'Abductor', muscleGroup: 'Adductors', sets: 3, category: 'arms'},
  {id: 'ex_calves', name: 'Calves', muscleGroup: 'Calves', sets: 3, category: 'arms'},

  // ── Core ────────────────────────────────────────────────────────────────
  {id: 'ex_ab_crunches', name: 'Ab Crunches', muscleGroup: 'Core', sets: 2, category: 'core'},
  {id: 'ex_side_bend', name: 'Side Bend', muscleGroup: 'Core', sets: 2, category: 'core'},
  {id: 'ex_leg_raises', name: 'Leg Raises', muscleGroup: 'Core', sets: 2, category: 'core'},
  {id: 'ex_oblique_twist', name: 'Oblique Twist', muscleGroup: 'Core', sets: 2, category: 'core'},
];

/** Stable timestamps keep the seed deterministic across installs. */
const SEED_TIME = '2026-01-01T00:00:00.000Z';

export function createDefaultExercises(): Exercise[] {
  return SEED.map(seed => ({
    id: seed.id,
    name: seed.name,
    muscleGroup: seed.muscleGroup,
    defaultSets: seed.sets,
    defaultRestSeconds: REST_BY_CATEGORY[seed.category],
    defaultWeight: seed.weight,
    defaultWeightUnit: seed.unit ?? 'kg',
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
  }));
}

export const LEG_EXERCISE_IDS = [
  'ex_leg_extension',
  'ex_hack_squat',
  'ex_leg_press',
  'ex_leg_curl',
  'ex_deadlift',
  'ex_abductor',
  'ex_calves',
] as const;

export const CORE_EXERCISE_IDS = [
  'ex_ab_crunches',
  'ex_side_bend',
  'ex_leg_raises',
  'ex_oblique_twist',
] as const;
