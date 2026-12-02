import type { Exercise, Routine, RoutineExercise } from '../types';

/**
 * Interleaves routine exercises by their primary muscle group in round-robin order.
 * Example: 4 biceps [1, 2, 3, 4] + 2 espalda [5, 6] => [1, 5, 2, 6, 3, 4].
 * Preserves relative order within each muscle group and order of first appearance.
 */
export function interleaveRoutineExercises(
  exercises: RoutineExercise[],
  exerciseMap: Map<string, Exercise>
): RoutineExercise[] {
  if (exercises.length <= 2) return exercises;

  const groupOrder: string[] = [];
  const buckets = new Map<string, RoutineExercise[]>();

  for (const item of exercises) {
    const group = exerciseMap.get(item.exerciseId)?.group || 'otros';
    if (!buckets.has(group)) {
      buckets.set(group, []);
      groupOrder.push(group);
    }
    buckets.get(group)!.push(item);
  }

  // Only 1 muscle group -> keep exact order
  if (groupOrder.length <= 1) return exercises;

  const result: RoutineExercise[] = [];
  let added = true;
  let round = 0;

  while (added) {
    added = false;
    for (const group of groupOrder) {
      const list = buckets.get(group)!;
      if (round < list.length) {
        result.push(list[round]);
        added = true;
      }
    }
    round += 1;
  }

  return result;
}

/**
 * Exports a routine to clean human-readable text format:
 * "Curl de bíceps con barra 2x15 repes con 10kg - Remo inclinado con barra 3x20 repes con 10 ladrillos"
 */
export function formatRoutineAsText(
  routine: Routine,
  exerciseMap: Map<string, Exercise>,
  options?: { includeHeader?: boolean; includeMobility?: boolean }
): string {
  const exerciseParts = routine.exercises.map((item) => {
    const ex = exerciseMap.get(item.exerciseId);
    const name = ex?.nameEs || `Ejercicio ${item.exerciseId}`;
    const unit = item.weightUnit || 'kg';
    const weightText =
      item.weightKg > 0
        ? unit === 'ladrillos'
          ? ` con ${item.weightKg} ${item.weightKg === 1 ? 'ladrillo' : 'ladrillos'}`
          : ` con ${item.weightKg}kg`
        : ' con peso corporal';
    const restText = item.restSec > 0 ? ` (desc. ${item.restSec}s)` : '';
    return `${name} ${item.sets}x${item.reps} repes${weightText}${restText}`;
  });

  const mainLine = exerciseParts.join(' - ');

  if (!options?.includeHeader && !options?.includeMobility) {
    return mainLine;
  }

  const lines: string[] = [];
  if (options?.includeHeader) {
    lines.push(`${routine.name}`);
  }
  if (options?.includeMobility && routine.mobility && routine.mobility.length > 0) {
    const mobNames = routine.mobility.map((m) => {
      const ex = exerciseMap.get(m.exerciseId);
      return `${ex?.nameEs || m.exerciseId} (${m.prescription})`;
    });
    lines.push(`Movilidad: ${mobNames.join(' - ')}`);
  }
  if (mainLine) {
    lines.push(mainLine);
  }
  return lines.join('\n');
}
