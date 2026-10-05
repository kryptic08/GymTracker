import {WorkoutTemplate, TemplateExercise} from '../types/workout';
import {CORE_EXERCISE_IDS, LEG_EXERCISE_IDS} from './defaultExercises';

const SEED_TIME = '2026-01-01T00:00:00.000Z';

type Row = [exerciseId: string, sets: number];

const rows = (list: Row[]): TemplateExercise[] =>
  list.map(([exerciseId, sets], index) => ({
    id: `tplex_${exerciseId}`,
    exerciseId,
    sets,
    restSeconds: 0, // resolved against the exercise default when materialising
    order: index,
  }));

/**
 * The five starter programs from §15. The spec defines one "LOWER / LEGS"
 * workout containing the leg block *and* the core block, while the default
 * schedule (§11) uses both `Legs` and `Lower` on different days. So `Legs`
 * holds the leg block and `Lower` holds the full leg + core program.
 */
export function createDefaultTemplates(): WorkoutTemplate[] {
  return [
    {
      id: 'tpl_push',
      name: 'Push',
      muscleSummary: ['Chest', 'Shoulders', 'Triceps'],
      exercises: rows([
        ['ex_incline_press', 3],
        ['ex_flat_db_press', 3],
        ['ex_cable_press', 3],
        ['ex_pec_deck_fly', 3],
        ['ex_shoulder_press', 3],
        ['ex_single_arm_tricep', 3],
        ['ex_tricep_pushdown', 3],
        ['ex_lateral_raise', 3],
        ['ex_face_pulls', 3],
      ]),
      createdAt: SEED_TIME,
      updatedAt: SEED_TIME,
    },
    {
      id: 'tpl_pull',
      name: 'Pull',
      muscleSummary: ['Back', 'Biceps', 'Traps'],
      exercises: rows([
        ['ex_lat_pulldown', 3],
        ['ex_seated_cable_row', 3],
        ['ex_upper_back_row', 3],
        ['ex_lat_pulldown_bar', 3],
        ['ex_db_shrugs', 3],
        ['ex_preacher_curl', 3],
        ['ex_hammer_curl', 3],
        ['ex_wrist_curl', 3],
      ]),
      createdAt: SEED_TIME,
      updatedAt: SEED_TIME,
    },
    {
      id: 'tpl_legs',
      name: 'Legs',
      muscleSummary: ['Quads', 'Hamstrings', 'Calves'],
      exercises: rows(LEG_EXERCISE_IDS.map(id => [id, 3] as Row)),
      createdAt: SEED_TIME,
      updatedAt: SEED_TIME,
    },
    {
      id: 'tpl_upper',
      name: 'Upper',
      muscleSummary: ['Upper Chest', 'Back', 'Shoulders'],
      exercises: rows([
        ['ex_incline_db_press', 2],
        ['ex_lat_pulldown', 2],
        ['ex_seated_cable_row', 2],
        ['ex_upper_back_row', 3],
        ['ex_db_press', 2],
        ['ex_pec_deck_fly', 2],
        ['ex_lateral_raise', 2],
        ['ex_tricep_pushdown', 3],
        ['ex_preacher_curl', 3],
        ['ex_hammer_curl', 3],
        ['ex_reverse_pec_deck', 3],
      ]),
      createdAt: SEED_TIME,
      updatedAt: SEED_TIME,
    },
    {
      id: 'tpl_lower',
      name: 'Lower',
      muscleSummary: ['Legs', 'Core'],
      exercises: rows([
        ...LEG_EXERCISE_IDS.map(id => [id, 3] as Row),
        ...CORE_EXERCISE_IDS.map(id => [id, 2] as Row),
      ]),
      createdAt: SEED_TIME,
      updatedAt: SEED_TIME,
    },
  ];
}

export const DEFAULT_TEMPLATE_IDS = {
  push: 'tpl_push',
  pull: 'tpl_pull',
  legs: 'tpl_legs',
  upper: 'tpl_upper',
  lower: 'tpl_lower',
} as const;
