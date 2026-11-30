import React, { useState, useEffect } from 'react';
import { X, Plus, Check, Calendar, Activity, Dumbbell } from 'lucide-react';
import type { Exercise, Routine, RoutineExercise, RoutineMobilityItem } from '../types';
import { JOINT_MOBILITY_ITEMS } from '../data/mobilityData';
import { ExerciseMedia } from './ExerciseMedia';

interface AddToRoutineModalProps {
  exercise: Exercise | null;
  defaultMode?: 'exercise' | 'mobility';
  routines: Routine[];
  onClose: () => void;
  onAddExercise: (routineId: string, config: Omit<RoutineExercise, 'uid'>) => void;
  onAddMobility: (routineId: string, config: Omit<RoutineMobilityItem, 'uid'>) => void;
  onCreateRoutineAndAdd: (
    routineName: string,
    payload:
      | { kind: 'exercise'; config: Omit<RoutineExercise, 'uid'> }
      | { kind: 'mobility'; config: Omit<RoutineMobilityItem, 'uid'> }
  ) => void;
}

export const AddToRoutineModal: React.FC<AddToRoutineModalProps> = ({
  exercise,
  defaultMode = 'exercise',
  routines,
  onClose,
  onAddExercise,
  onAddMobility,
  onCreateRoutineAndAdd,
}) => {
  const [selectedRoutineId, setSelectedRoutineId] = useState<string>(routines[0]?.id || '__new__');
  const [newRoutineName, setNewRoutineName] = useState('');
  const [mode, setMode] = useState<'exercise' | 'mobility'>(defaultMode);
  const [sets, setSets] = useState(4);
  const [reps, setReps] = useState('10-12');
  const [weightKg, setWeightKg] = useState(20);
  const [restSec, setRestSec] = useState(90);
  const [prescription, setPrescription] = useState('2 × 12 reps controladas');

  useEffect(() => {
    if (!exercise) return;
    const mobMatch = JOINT_MOBILITY_ITEMS.find((m) => m.exerciseId === exercise.id);
    setMode(defaultMode === 'mobility' || Boolean(mobMatch) ? 'mobility' : 'exercise');
    setPrescription(mobMatch?.prescription || '2 × 12 reps controladas');
    setSelectedRoutineId(routines[0]?.id || '__new__');
  }, [exercise, defaultMode, routines]);

  if (!exercise) return null;

  const isCreatingNew = selectedRoutineId === '__new__' || routines.length === 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (mode === 'mobility') {
      const config: Omit<RoutineMobilityItem, 'uid'> = {
        exerciseId: exercise.id,
        prescription: prescription.trim() || '2 × 12 reps',
      };
      if (isCreatingNew) {
        const name = newRoutineName.trim() || 'Mi rutina personalizada';
        onCreateRoutineAndAdd(name, { kind: 'mobility', config });
      } else {
        onAddMobility(selectedRoutineId, config);
      }
    } else {
      const config: Omit<RoutineExercise, 'uid'> = {
        exerciseId: exercise.id,
        sets: Math.max(1, sets),
        reps: reps.trim() || '10',
        weightKg: Math.max(0, weightKg),
        restSec: Math.max(15, restSec),
      };
      if (isCreatingNew) {
        const name = newRoutineName.trim() || `Mi rutina de ${exercise.bodyPartEs}`;
        onCreateRoutineAndAdd(name, { kind: 'exercise', config });
      } else {
        onAddExercise(selectedRoutineId, config);
      }
    }

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white dark:bg-[#161312] border border-stone-200 dark:border-white/10 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200/80 dark:border-white/[0.08]">
          <h3 className="font-display font-bold text-lg text-stone-900 dark:text-white">
            Agregar a mi rutina
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-stone-500 hover:bg-stone-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {/* Selected exercise preview */}
          <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-stone-50 dark:bg-white/[0.04] border border-stone-200/70 dark:border-white/[0.06]">
            <ExerciseMedia
              imgPath={exercise.img}
              gifPath={exercise.gif}
              alt={exercise.nameEs}
              animate={false}
              size="sm"
              className="w-14 h-14 shrink-0"
            />
            <div className="min-w-0">
              <p className="font-semibold text-sm text-stone-900 dark:text-white truncate">
                {exercise.nameEs}
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {exercise.targetEs} · {exercise.equipmentEs}
              </p>
            </div>
          </div>

          {/* Section Target Switch: Warmup Mobility vs Main Exercise */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-stone-100 dark:bg-white/[0.05]">
            <button
              type="button"
              onClick={() => setMode('mobility')}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                mode === 'mobility'
                  ? 'bg-teal-500 text-stone-950 shadow-xs'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              Movilidad Articular
            </button>
            <button
              type="button"
              onClick={() => setMode('exercise')}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                mode === 'exercise'
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              <Dumbbell className="w-3.5 h-3.5" />
              Ejercicio Principal
            </button>
          </div>

          {/* Choose Routine */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Seleccioná una rutina
            </label>
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {routines.map((routine) => {
                const active = selectedRoutineId === routine.id;
                return (
                  <button
                    key={routine.id}
                    type="button"
                    onClick={() => setSelectedRoutineId(routine.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-orange-500 bg-orange-500/10 text-stone-900 dark:text-white'
                        : 'border-stone-200 dark:border-white/10 hover:bg-stone-50 dark:hover:bg-white/[0.04] text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: routine.color }}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{routine.name}</p>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400">
                          {(routine.mobility?.length || 0)} movilidad · {routine.exercises.length} ejercicios
                        </p>
                      </div>
                    </div>
                    {active && <Check className="w-4 h-4 text-orange-500 shrink-0" />}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setSelectedRoutineId('__new__')}
                className={`w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-dashed text-sm font-semibold transition-all cursor-pointer ${
                  isCreatingNew
                    ? 'border-orange-500 bg-orange-500/10 text-orange-600 dark:text-orange-400'
                    : 'border-stone-300 dark:border-white/15 text-stone-500 dark:text-stone-400'
                }`}
              >
                <Plus className="w-4 h-4" />
                Crear nueva rutina
              </button>
            </div>

            {isCreatingNew && (
              <input
                type="text"
                value={newRoutineName}
                onChange={(e) => setNewRoutineName(e.target.value)}
                placeholder="Ej: Día de Pecho y Tríceps"
                className="w-full px-3.5 py-2.5 rounded-xl bg-stone-100 dark:bg-white/[0.06] border border-stone-200 dark:border-white/10 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            )}
          </div>

          {/* Conditional Fields */}
          {mode === 'mobility' ? (
            <div>
              <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1">
                Series / Tiempo de calentamiento
              </label>
              <input
                type="text"
                value={prescription}
                onChange={(e) => setPrescription(e.target.value)}
                placeholder="Ej: 2 × 12 reps o 2 × 30 seg por lado"
                className="w-full px-3.5 py-2.5 rounded-xl bg-stone-100 dark:bg-white/[0.06] border border-stone-200 dark:border-white/10 text-sm font-semibold text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400"
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1">
                  Series
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={sets}
                  onChange={(e) => setSets(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-stone-100 dark:bg-white/[0.06] border border-stone-200 dark:border-white/10 text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1">
                  Repeticiones
                </label>
                <input
                  type="text"
                  value={reps}
                  onChange={(e) => setReps(e.target.value)}
                  placeholder="10-12"
                  className="w-full px-3 py-2 rounded-xl bg-stone-100 dark:bg-white/[0.06] border border-stone-200 dark:border-white/10 text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1">
                  Peso objetivo (kg)
                </label>
                <input
                  type="number"
                  min={0}
                  step={2.5}
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-stone-100 dark:bg-white/[0.06] border border-stone-200 dark:border-white/10 text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1">
                  Descanso (seg)
                </label>
                <input
                  type="number"
                  min={15}
                  max={300}
                  step={15}
                  value={restSec}
                  onChange={(e) => setRestSec(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-stone-100 dark:bg-white/[0.06] border border-stone-200 dark:border-white/10 text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            className={`w-full py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer ${
              mode === 'mobility'
                ? 'bg-teal-500 hover:bg-teal-400 text-stone-950 shadow-teal-500/20'
                : 'bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white shadow-orange-500/25'
            }`}
          >
            <Calendar className="w-4 h-4" />
            {mode === 'mobility' ? 'Guardar en Movilidad de la rutina' : 'Guardar en la rutina'}
          </button>
        </form>
      </div>
    </div>
  );
};
