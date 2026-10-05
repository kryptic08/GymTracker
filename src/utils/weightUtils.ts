import {WorkoutSet, WeightUnit} from '../types/workout';

export const KG_PER_LB = 0.45359237;

export function convertKgToLb(kg: number): number {
  return kg / KG_PER_LB;
}

export function convertLbToKg(lb: number): number {
  return lb * KG_PER_LB;
}

export function convert(weight: number, from: WeightUnit, to: WeightUnit): number {
  if (from === to) {
    return weight;
  }
  return from === 'kg' ? convertKgToLb(weight) : convertLbToKg(weight);
}

/** Normalise to kilograms for maths that must not mix units. */
export function toKg(weight: number, unit: WeightUnit): number {
  return unit === 'kg' ? weight : convertLbToKg(weight);
}

export function fromKg(kg: number, unit: WeightUnit): number {
  return unit === 'kg' ? kg : convertKgToLb(kg);
}

export function unitLabel(unit: WeightUnit): string {
  return unit;
}

/** Trim float noise: `32.5` stays, `32.499999999` becomes `32.5`. */
export function roundWeight(weight: number, decimals = 2): number {
  const f = 10 ** decimals;
  return Math.round(weight * f) / f;
}

export function formatWeight(weight: number, unit: WeightUnit): string {
  const value = roundWeight(weight, weight >= 100 ? 0 : 1);
  return `${value} ${unit}`;
}

export function otherUnit(unit: WeightUnit): WeightUnit {
  return unit === 'kg' ? 'lb' : 'kg';
}

export function isCompletedSet(set: WorkoutSet): boolean {
  return set.completed && set.reps > 0;
}
