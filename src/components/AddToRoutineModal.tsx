import React, { useState, useEffect } from 'react';
import { X, Plus, Check, Calendar, Activity, Dumbbell } from 'lucide-react';
import type {
  Exercise,
  Routine,
  RoutineExercise,
  RoutineMobilityItem,
  WeightUnit,
} from '../types';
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
  const [sets, setSets] = useState(3);
  const [reps, setReps] = useState('12');
  const [weightKg, setWeightKg] = useState(10);
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg');
  const [restSec, setRestSec] = useState(0); // Opcional (0 = sin descanso)
  const [prescription, setPrescription] = useState('2 × 12 reps controladas');

  useEffect(() => {
    if (!exercise) return;
    const mobMatch = JOINT_MOBILITY_ITEMS.find((m) => m.exerciseId === exercise.id);
    setMode(defaultMode === 'mobility' || Boolean(mobMatch) ? 'mobility' : 'exercise');
    setPrescription(mobMatch?.prescription || '2 × 12 reps controladas');
    setSelectedRoutineId(routines[0]?.id || '__new__');
    setWeightUnit('kg');
    setRestSec(0);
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
        weightUnit,
        restSec: Math.max(0, restSec),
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
        role="dialog"
        aria-modal="true"
        className="w-full sm:max-w-md theme-card border rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b theme-border">
          <h3 className="font-display font-bold text-lg theme-text">
            Agregar a mi rutina
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center theme-muted theme-soft cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {/* Preview */}
          <div className="flex items-center gap-3 p-2.5 rounded-2xl theme-soft border">
            <ExerciseMedia
              imgPath={exercise.img}
              gifPath={exercise.gif}
              alt={exercise.nameEs}
              animate={true}
              size="sm"
              className="w-14 h-14 shrink-0"
            />
            <div className="min-w-0">
              <p className="font-semibold text-sm theme-text truncate">{exercise.nameEs}</p>
              <p className="text-xs theme-muted">
                {exercise.targetEs} · {exercise.equipmentEs}
              </p>
            </div>
          </div>

          {/* Mode Toggle */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl theme-soft">
            <button
              type="button"
              onClick={() => setMode('mobility')}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                mode === 'mobility'
                  ? 'bg-teal-500 text-stone-950 shadow-xs'
                  : 'theme-muted'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              Movilidad Articular
            </button>
            <button
              type="button"
              onClick={() => setMode('exercise')}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                mode === 'exercise' ? 'theme-accent-solid shadow-xs' : 'theme-muted'
              }`}
            >
              <Dumbbell className="w-3.5 h-3.5" />
              Ejercicio Principal
            </button>
          </div>

          {/* Choose Routine */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider theme-muted">
              Elegí a qué rutina agregarlo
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
                      active ? 'theme-accent-soft theme-text' : 'theme-soft theme-text'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: routine.color }}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{routine.name}</p>
                        <p className="text-[11px] theme-muted">
                          {routine.isTemporary ? 'Temporal · ' : ''}
                          {routine.mobility?.length || 0} movilidad · {routine.exercises.length} ejercicios
                        </p>
                      </div>
                    </div>
                    {active && <Check className="w-4 h-4 theme-accent-text shrink-0" />}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setSelectedRoutineId('__new__')}
                className={`w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-dashed text-sm font-semibold transition-all cursor-pointer ${
                  isCreatingNew ? 'theme-accent-soft theme-accent-text' : 'theme-border theme-muted'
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
                className="w-full px-3.5 py-2.5 rounded-xl theme-soft border text-sm theme-text focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
            )}
          </div>

          {mode === 'mobility' ? (
            <div>
              <label className="block text-xs font-medium theme-muted mb-1">
                Series / Tiempo de calentamiento
              </label>
              <input
                type="text"
                value={prescription}
                onChange={(e) => setPrescription(e.target.value)}
                placeholder="Ej: 2 × 12 reps o 2 × 30 seg por lado"
                className="w-full px-3.5 py-2.5 rounded-xl theme-soft border text-sm font-semibold theme-text focus:outline-none focus:ring-2 focus:ring-teal-400"
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium theme-muted mb-1">Series</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={sets}
                    onChange={(e) => setSets(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl theme-soft border text-sm font-semibold tabular-nums theme-text focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium theme-muted mb-1">Repeticiones</label>
                  <input
                    type="text"
                    value={reps}
                    onChange={(e) => setReps(e.target.value)}
                    placeholder="10-12"
                    className="w-full px-3 py-2 rounded-xl theme-soft border text-sm font-semibold tabular-nums theme-text focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                </div>
              </div>

              {/* Weight + Unit (kg / ladrillos) */}
              <div className="grid grid-cols-12 gap-2 items-end">
                <div className="col-span-7">
                  <label className="block text-xs font-medium theme-muted mb-1">
                    Carga ({weightUnit === 'ladrillos' ? 'ladrillos' : 'kg'})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={weightUnit === 'ladrillos' ? 1 : 2.5}
                    value={weightKg}
                    onChange={(e) => setWeightKg(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl theme-soft border text-sm font-semibold tabular-nums theme-text focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                </div>
                <div className="col-span-5 grid grid-cols-2 p-1 rounded-xl theme-soft border">
                  <button
                    type="button"
                    onClick={() => setWeightUnit('kg')}
                    className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      weightUnit === 'kg' ? 'theme-accent-solid' : 'theme-muted'
                    }`}
                  >
                    kg
                  </button>
                  <button
                    type="button"
                    onClick={() => setWeightUnit('ladrillos')}
                    className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      weightUnit === 'ladrillos' ? 'theme-accent-solid' : 'theme-muted'
                    }`}
                  >
                    Ladr.
                  </button>
                </div>
              </div>

              {/* Optional Rest Timer */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium theme-muted">
                    Descanso en seg <span className="opacity-75">(opcional, 0 = sin descanso)</span>
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={300}
                    step={15}
                    value={restSec}
                    onChange={(e) => setRestSec(Math.max(0, Number(e.target.value)))}
                    className="w-24 px-3 py-2 rounded-xl theme-soft border text-sm font-semibold tabular-nums theme-text focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                  <div className="flex flex-wrap gap-1 flex-1">
                    {[0, 60, 90, 120].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setRestSec(sec)}
                        className={`px-2 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                          restSec === sec ? 'theme-accent-solid' : 'theme-soft theme-muted'
                        }`}
                      >
                        {sec === 0 ? 'Sin' : `${sec}s`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            className={`w-full py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer ${
              mode === 'mobility'
                ? 'bg-teal-500 hover:bg-teal-400 text-stone-950'
                : 'theme-accent-btn'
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
