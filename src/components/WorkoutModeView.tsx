import React, { useState, useEffect, useMemo } from 'react';
import {
  Play,
  Check,
  Timer,
  Plus,
  Trash2,
  Trophy,
  X,
  Dumbbell,
  ChevronDown,
  ChevronUp,
  SkipForward,
  Flame,
  Calendar,
  Activity,
} from 'lucide-react';
import type { ActiveWorkout, DayOfWeek, Exercise, Routine, WorkoutLog } from '../types';
import { JOINT_MOBILITY_ITEMS } from '../data/mobilityData';
import { formatDuration, playRestTimerBeep } from '../utils/storage';
import { ExerciseMedia } from './ExerciseMedia';

interface WorkoutModeViewProps {
  activeWorkout: ActiveWorkout | null;
  routines: Routine[];
  exerciseMap: Map<string, Exercise>;
  onStartRoutine: (routine: Routine) => void;
  onUpdateActiveWorkout: (workout: ActiveWorkout) => void;
  onFinishWorkout: (log: WorkoutLog) => void;
  onCancelWorkout: () => void;
  onSelectExercise: (ex: Exercise) => void;
}

function getTodayDayId(): DayOfWeek {
  const map: DayOfWeek[] = ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'];
  return map[new Date().getDay()];
}

export const WorkoutModeView: React.FC<WorkoutModeViewProps> = ({
  activeWorkout,
  routines,
  exerciseMap,
  onStartRoutine,
  onUpdateActiveWorkout,
  onFinishWorkout,
  onCancelWorkout,
  onSelectExercise,
}) => {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [restRemaining, setRestRemaining] = useState<number>(0);
  const [restTotal, setRestTotal] = useState<number>(90);
  const [expandedGifUid, setExpandedGifUid] = useState<string | null>(null);
  const [completedSummary, setCompletedSummary] = useState<WorkoutLog | null>(null);

  const mobilityTitleMap = useMemo(
    () => new Map(JOINT_MOBILITY_ITEMS.map((m) => [m.exerciseId, m.titleEs])),
    []
  );

  useEffect(() => {
    if (!activeWorkout) {
      setElapsedSec(0);
      return;
    }
    const tick = () => {
      setElapsedSec(Math.max(0, Math.floor((Date.now() - activeWorkout.startedAt) / 1000)));
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [activeWorkout]);

  useEffect(() => {
    if (restRemaining <= 0) return;
    const id = window.setInterval(() => {
      setRestRemaining((prev) => {
        if (prev <= 1) {
          playRestTimerBeep();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [restRemaining > 0]);

  const stats = useMemo(() => {
    if (!activeWorkout) return { totalSets: 0, doneSets: 0, volumeKg: 0, mobDone: 0, mobTotal: 0 };
    let totalSets = 0;
    let doneSets = 0;
    let volumeKg = 0;
    for (const ex of activeWorkout.exercises) {
      for (const s of ex.sets) {
        totalSets += 1;
        if (s.completed) {
          doneSets += 1;
          volumeKg += (s.weightKg || 0) * (s.reps || 0);
        }
      }
    }
    const mobList = activeWorkout.mobility || [];
    const mobTotal = mobList.length;
    const mobDone = mobList.filter((m) => m.completed).length;
    return { totalSets, doneSets, volumeKg, mobDone, mobTotal };
  }, [activeWorkout]);

  const startRest = (seconds: number) => {
    setRestTotal(seconds);
    setRestRemaining(seconds);
  };

  const toggleMobilityCheck = (uid: string) => {
    if (!activeWorkout) return;
    onUpdateActiveWorkout({
      ...activeWorkout,
      mobility: (activeWorkout.mobility || []).map((m) =>
        m.uid === uid ? { ...m, completed: !m.completed } : m
      ),
    });
  };

  const toggleSet = (exUid: string, setIdx: number) => {
    if (!activeWorkout) return;
    let triggeredRest: number | null = null;

    const updated: ActiveWorkout = {
      ...activeWorkout,
      exercises: activeWorkout.exercises.map((ex) => {
        if (ex.uid !== exUid) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, idx) => {
            if (idx !== setIdx) return s;
            const nextCompleted = !s.completed;
            if (nextCompleted) triggeredRest = ex.restSec;
            return { ...s, completed: nextCompleted };
          }),
        };
      }),
    };

    onUpdateActiveWorkout(updated);
    if (triggeredRest !== null) {
      startRest(triggeredRest);
    }
  };

  const updateSetField = (
    exUid: string,
    setIdx: number,
    field: 'weightKg' | 'reps',
    value: number
  ) => {
    if (!activeWorkout) return;
    onUpdateActiveWorkout({
      ...activeWorkout,
      exercises: activeWorkout.exercises.map((ex) => {
        if (ex.uid !== exUid) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, idx) =>
            idx === setIdx ? { ...s, [field]: Math.max(0, value) } : s
          ),
        };
      }),
    });
  };

  const addSetToExercise = (exUid: string) => {
    if (!activeWorkout) return;
    onUpdateActiveWorkout({
      ...activeWorkout,
      exercises: activeWorkout.exercises.map((ex) => {
        if (ex.uid !== exUid) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              setNumber: ex.sets.length + 1,
              weightKg: last ? last.weightKg : 20,
              reps: last ? last.reps : 10,
              completed: false,
            },
          ],
        };
      }),
    });
  };

  const removeLastSet = (exUid: string) => {
    if (!activeWorkout) return;
    onUpdateActiveWorkout({
      ...activeWorkout,
      exercises: activeWorkout.exercises.map((ex) => {
        if (ex.uid !== exUid || ex.sets.length <= 1) return ex;
        return {
          ...ex,
          sets: ex.sets.slice(0, -1),
        };
      }),
    });
  };

  const handleFinish = () => {
    if (!activeWorkout) return;
    const groups = new Set<Exercise['group']>();
    activeWorkout.exercises.forEach((exLog) => {
      const ex = exerciseMap.get(exLog.exerciseId);
      if (ex) groups.add(ex.group);
    });

    const log: WorkoutLog = {
      id: `log-${Date.now()}`,
      routineId: activeWorkout.routineId,
      routineName: activeWorkout.routineName,
      date: new Date().toISOString(),
      durationSec: Math.max(1, elapsedSec),
      totalSets: stats.doneSets,
      totalVolumeKg: Math.round(stats.volumeKg),
      exerciseCount: activeWorkout.exercises.length,
      muscleGroups: Array.from(groups),
    };

    setRestRemaining(0);
    setCompletedSummary(log);
    onFinishWorkout(log);
  };

  if (completedSummary && !activeWorkout) {
    return (
      <div className="max-w-xl mx-auto py-6">
        <div className="rounded-3xl bg-white dark:bg-[#161312] border border-orange-500/40 p-7 text-center shadow-xl space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-orange-500/15 text-orange-500 flex items-center justify-center mx-auto">
            <Trophy className="w-8 h-8" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-orange-500">
              ¡Entrenamiento completado!
            </p>
            <h2 className="font-display font-bold text-2xl text-stone-900 dark:text-white mt-1">
              {completedSummary.routineName}
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-white/[0.04]">
              <p className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">Duración</p>
              <p className="font-display font-bold text-lg text-stone-900 dark:text-white tabular-nums mt-0.5">
                {formatDuration(completedSummary.durationSec)}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-white/[0.04]">
              <p className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">Series</p>
              <p className="font-display font-bold text-lg text-stone-900 dark:text-white tabular-nums mt-0.5">
                {completedSummary.totalSets}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-white/[0.04]">
              <p className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">Volumen</p>
              <p className="font-display font-bold text-lg text-stone-900 dark:text-white tabular-nums mt-0.5">
                {completedSummary.totalVolumeKg.toLocaleString('es-AR')} kg
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCompletedSummary(null)}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white font-bold text-sm cursor-pointer"
          >
            Volver a mis sesiones
          </button>
        </div>
      </div>
    );
  }

  if (!activeWorkout) {
    const todayId = getTodayDayId();
    const todayRoutines = routines.filter((r) => r.days.includes(todayId));
    const otherRoutines = routines.filter((r) => !r.days.includes(todayId));

    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-stone-900 dark:text-white">
            Modo Entrenamiento
          </h1>
          <p className="text-sm text-stone-500 dark:text-stone-400 mt-0.5">
            Empezá por tu movilidad articular, registrá tus series con cronómetro automático y guardá tus marcas al terminar.
          </p>
        </div>

        {todayRoutines.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-500">
              <Flame className="w-4 h-4" />
              Programado para hoy
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {todayRoutines.map((routine) => (
                <div
                  key={routine.id}
                  className="p-5 rounded-3xl bg-gradient-to-br from-[#1B1411] via-[#151110] to-[#21140C] text-white border border-orange-500/40 shadow-xl flex flex-col gap-4"
                >
                  <div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-500/20 text-orange-300 text-[11px] font-bold mb-2">
                      <Calendar className="w-3 h-3" />
                      Hoy
                    </span>
                    <h3 className="font-display font-bold text-xl">{routine.name}</h3>
                    <p className="text-xs text-stone-300 mt-1">
                      {(routine.mobility?.length || 0) > 0
                        ? `${routine.mobility?.length} movilidad · `
                        : ''}
                      {routine.exercises.length} ejercicios ·{' '}
                      {routine.exercises.reduce((s, e) => s + e.sets, 0)} series totales
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartRoutine(routine)}
                    disabled={routine.exercises.length === 0 && (routine.mobility?.length || 0) === 0}
                    className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 disabled:opacity-40 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Comenzar entrenamiento
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Todas tus rutinas
          </h2>
          {routines.length === 0 ? (
            <div className="p-8 rounded-3xl bg-white dark:bg-[#161312] border border-stone-200 dark:border-white/[0.08] text-center space-y-2">
              <Dumbbell className="w-8 h-8 text-stone-400 mx-auto" />
              <p className="text-sm font-semibold text-stone-700 dark:text-stone-200">
                Creá o cargá una rutina en la pestaña &ldquo;Rutinas&rdquo; para comenzar a entrenar.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(todayRoutines.length > 0 ? otherRoutines : routines).map((routine) => (
                <div
                  key={routine.id}
                  className="p-5 rounded-3xl bg-white dark:bg-[#161312] border border-stone-200/80 dark:border-white/[0.08] flex flex-col gap-4"
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className="w-3 h-3 rounded-full mt-1.5 shrink-0"
                      style={{ backgroundColor: routine.color }}
                    />
                    <div className="min-w-0">
                      <h3 className="font-bold text-base text-stone-900 dark:text-white leading-snug">
                        {routine.name}
                      </h3>
                      <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                        {(routine.mobility?.length || 0) > 0
                          ? `${routine.mobility?.length} movilidad · `
                          : ''}
                        {routine.exercises.length} ejercicios ·{' '}
                        {routine.exercises.reduce((s, e) => s + e.sets, 0)} series
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartRoutine(routine)}
                    disabled={routine.exercises.length === 0 && (routine.mobility?.length || 0) === 0}
                    className="mt-auto w-full py-2.5 px-4 rounded-xl bg-stone-900 dark:bg-white/[0.09] hover:bg-orange-500 dark:hover:bg-orange-500 disabled:opacity-40 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Iniciar sesión
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  const totalWorkUnits = stats.totalSets + stats.mobTotal;
  const doneWorkUnits = stats.doneSets + stats.mobDone;
  const progressPct =
    totalWorkUnits > 0 ? Math.round((doneWorkUnits / totalWorkUnits) * 100) : 0;

  return (
    <div className="space-y-5 pb-6">
      {/* Sticky HUD */}
      <div className="sticky top-16 lg:top-20 z-30 rounded-3xl bg-[#161210]/95 backdrop-blur-md border border-orange-500/25 p-4 sm:p-5 text-white shadow-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-pulse-ring" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-orange-400">
                Sesión en curso
              </span>
            </div>
            <h1 className="font-display font-bold text-lg sm:text-xl truncate mt-0.5">
              {activeWorkout.routineName}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancelWorkout}
              title="Descartar sesión"
              className="p-2.5 rounded-xl bg-white/10 hover:bg-rose-500/20 text-stone-300 hover:text-rose-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleFinish}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white font-bold text-xs sm:text-sm cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              Finalizar
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="py-2 px-2.5 rounded-xl bg-white/[0.06]">
            <p className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">
              Tiempo
            </p>
            <p className="font-display font-bold text-sm sm:text-base tabular-nums">
              {formatDuration(elapsedSec)}
            </p>
          </div>
          <div className="py-2 px-2.5 rounded-xl bg-white/[0.06]">
            <p className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">
              Progreso
            </p>
            <p className="font-display font-bold text-sm sm:text-base tabular-nums text-orange-400">
              {doneWorkUnits}/{totalWorkUnits} ({progressPct}%)
            </p>
          </div>
          <div className="py-2 px-2.5 rounded-xl bg-white/[0.06]">
            <p className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">
              Volumen
            </p>
            <p className="font-display font-bold text-sm sm:text-base tabular-nums">
              {Math.round(stats.volumeKg).toLocaleString('es-AR')} kg
            </p>
          </div>
        </div>

        <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-orange-500 via-amber-400 to-teal-400 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {restRemaining > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
            <div className="flex items-center gap-2">
              <Timer className="w-4 h-4 text-amber-400 animate-pulse" />
              <span className="text-xs font-semibold text-amber-300">Descanso:</span>
              <span className="font-display font-bold text-lg text-white tabular-nums">
                {formatDuration(restRemaining)}
              </span>
              <span className="text-[11px] text-stone-400 tabular-nums">
                / {formatDuration(restTotal)}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRestRemaining((r) => Math.max(5, r - 15))}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
              >
                -15s
              </button>
              <button
                type="button"
                onClick={() => {
                  setRestRemaining((r) => r + 15);
                  setRestTotal((t) => Math.max(t, restRemaining + 15));
                }}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
              >
                +15s
              </button>
              <button
                type="button"
                onClick={() => setRestRemaining(0)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400/20 text-amber-300 hover:bg-amber-400/30 text-xs font-bold cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
                Saltar
              </button>
            </div>
          </div>
        )}
      </div>

      {/* PHASE 1: JOINT MOBILITY CHECKLIST */}
      {activeWorkout.mobility && activeWorkout.mobility.length > 0 && (
        <section className="rounded-3xl bg-white dark:bg-[#161312] border border-teal-500/30 overflow-hidden">
          <div className="px-4 py-3.5 bg-teal-500/10 border-b border-teal-500/20 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <h2 className="font-display font-bold text-sm sm:text-base text-stone-900 dark:text-white">
                Fase 1 · Movilidad Articular ({stats.mobDone}/{stats.mobTotal})
              </h2>
            </div>
            <span className="text-[11px] font-bold text-teal-700 dark:text-teal-300">
              Calentamiento
            </span>
          </div>

          <div className="p-3.5 space-y-2.5">
            {activeWorkout.mobility.map((mob) => {
              const ex = exerciseMap.get(mob.exerciseId);
              if (!ex) return null;
              const title = mobilityTitleMap.get(mob.exerciseId) || ex.nameEs;
              const isOpen = expandedGifUid === mob.uid;

              return (
                <div
                  key={mob.uid}
                  className={`rounded-2xl border transition-colors overflow-hidden ${
                    mob.completed
                      ? 'bg-teal-500/10 border-teal-500/35'
                      : 'bg-stone-50 dark:bg-white/[0.03] border-stone-200/70 dark:border-white/[0.06]'
                  }`}
                >
                  <div className="p-3 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => toggleMobilityCheck(mob.uid)}
                      aria-label={`Completar ${title}`}
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                        mob.completed
                          ? 'bg-teal-500 text-stone-950'
                          : 'bg-stone-200/80 dark:bg-white/10 text-stone-400'
                      }`}
                    >
                      <Check className="w-5 h-5 stroke-[2.5]" />
                    </button>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`font-bold text-sm leading-snug ${
                          mob.completed
                            ? 'line-through text-stone-400'
                            : 'text-stone-900 dark:text-white'
                        }`}
                      >
                        {title}
                      </p>
                      <p className="text-xs font-semibold text-teal-600 dark:text-teal-400">
                        {mob.prescription}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedGifUid(isOpen ? null : mob.uid)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-white/[0.08] border border-stone-200 dark:border-white/10 text-xs font-semibold text-stone-700 dark:text-stone-200 shrink-0 cursor-pointer"
                    >
                      <span>GIF</span>
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  {isOpen && (
                    <div className="px-4 pb-4 pt-2 border-t border-stone-200/60 dark:border-white/[0.06] flex flex-col sm:flex-row items-center gap-4">
                      <ExerciseMedia
                        imgPath={ex.img}
                        gifPath={ex.gif}
                        alt={title}
                        animate={true}
                        size="md"
                        className="w-40 h-40 shrink-0"
                      />
                      <ul className="space-y-1.5 text-xs text-stone-600 dark:text-stone-300">
                        {ex.steps.slice(0, 3).map((step, i) => (
                          <li key={i}>
                            <strong className="text-stone-900 dark:text-white">{i + 1}.</strong>{' '}
                            {step}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* PHASE 2: STRENGTH EXERCISES */}
      <div className="space-y-4">
        {activeWorkout.exercises.map((exLog, exIdx) => {
          const ex = exerciseMap.get(exLog.exerciseId);
          if (!ex) return null;
          const isGifOpen = expandedGifUid === exLog.uid;
          const allDone = exLog.sets.every((s) => s.completed);

          return (
            <div
              key={exLog.uid}
              className={`rounded-3xl bg-white dark:bg-[#161312] border transition-colors overflow-hidden ${
                allDone
                  ? 'border-orange-500/50'
                  : 'border-stone-200/80 dark:border-white/[0.08]'
              }`}
            >
              <div className="p-4 flex items-center gap-3 border-b border-stone-100 dark:border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => setExpandedGifUid(isGifOpen ? null : exLog.uid)}
                  className="shrink-0 focus:outline-none"
                >
                  <ExerciseMedia
                    imgPath={ex.img}
                    gifPath={ex.gif}
                    alt={ex.nameEs}
                    animate={false}
                    size="sm"
                    className="w-14 h-14"
                  />
                </button>

                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-bold text-stone-400">
                    Ejercicio {exIdx + 1} · Descanso {exLog.restSec}s
                  </span>
                  <h3 className="font-bold text-sm sm:text-base text-stone-900 dark:text-white truncate">
                    {ex.nameEs}
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    {ex.targetEs} · {ex.equipmentEs}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setExpandedGifUid(isGifOpen ? null : exLog.uid)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-stone-100 dark:bg-white/[0.07] text-xs font-semibold text-stone-700 dark:text-stone-200 shrink-0 cursor-pointer"
                >
                  <span>GIF</span>
                  {isGifOpen ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              {isGifOpen && (
                <div className="p-4 bg-stone-50 dark:bg-white/[0.02] border-b border-stone-100 dark:border-white/[0.06] flex flex-col sm:flex-row items-center gap-4">
                  <ExerciseMedia
                    imgPath={ex.img}
                    gifPath={ex.gif}
                    alt={ex.nameEs}
                    animate={true}
                    size="md"
                    className="w-44 h-44 shrink-0"
                  />
                  <div className="space-y-2 flex-1 min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-orange-500">
                      Recordatorio técnico
                    </p>
                    <ul className="space-y-1.5 text-xs text-stone-600 dark:text-stone-300">
                      {ex.steps.slice(0, 3).map((step, i) => (
                        <li key={i} className="leading-relaxed">
                          <strong className="text-stone-900 dark:text-white">{i + 1}.</strong> {step}
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={() => onSelectExercise(ex)}
                      className="text-xs font-bold text-orange-500 hover:underline cursor-pointer"
                    >
                      Ver ficha completa →
                    </button>
                  </div>
                </div>
              )}

              <div className="p-4 space-y-2">
                <div className="grid grid-cols-12 gap-2 px-1 text-[10px] font-bold uppercase tracking-wider text-stone-400">
                  <span className="col-span-2 text-center">Serie</span>
                  <span className="col-span-4 text-center">Peso (kg)</span>
                  <span className="col-span-4 text-center">Reps</span>
                  <span className="col-span-2 text-center">Listo</span>
                </div>

                {exLog.sets.map((set, sIdx) => (
                  <div
                    key={set.setNumber}
                    className={`grid grid-cols-12 gap-2 items-center p-1.5 rounded-xl transition-colors ${
                      set.completed
                        ? 'bg-orange-500/12 dark:bg-orange-500/12'
                        : 'bg-stone-50 dark:bg-white/[0.03]'
                    }`}
                  >
                    <span className="col-span-2 text-center text-xs font-bold tabular-nums text-stone-500 dark:text-stone-400">
                      #{set.setNumber}
                    </span>

                    <div className="col-span-4">
                      <input
                        type="number"
                        min={0}
                        step={2.5}
                        value={set.weightKg}
                        onChange={(e) =>
                          updateSetField(exLog.uid, sIdx, 'weightKg', Number(e.target.value))
                        }
                        className="w-full text-center py-2 px-2 rounded-lg bg-white dark:bg-[#100D0C] border border-stone-200 dark:border-white/10 text-sm font-bold tabular-nums focus:outline-none focus:ring-1 focus:ring-orange-500"
                      />
                    </div>

                    <div className="col-span-4">
                      <input
                        type="number"
                        min={1}
                        max={200}
                        value={set.reps}
                        onChange={(e) =>
                          updateSetField(exLog.uid, sIdx, 'reps', Number(e.target.value))
                        }
                        className="w-full text-center py-2 px-2 rounded-lg bg-white dark:bg-[#100D0C] border border-stone-200 dark:border-white/10 text-sm font-bold tabular-nums focus:outline-none focus:ring-1 focus:ring-orange-500"
                      />
                    </div>

                    <div className="col-span-2 flex justify-center">
                      <button
                        type="button"
                        onClick={() => toggleSet(exLog.uid, sIdx)}
                        aria-label={`Marcar serie ${set.setNumber}`}
                        className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                          set.completed
                            ? 'bg-orange-500 text-white shadow-sm'
                            : 'bg-stone-200/80 dark:bg-white/10 text-stone-400 hover:bg-stone-300 dark:hover:bg-white/20'
                        }`}
                      >
                        <Check className="w-5 h-5 stroke-[2.5]" />
                      </button>
                    </div>
                  </div>
                ))}

                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => addSetToExercise(exLog.uid)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stone-100 dark:bg-white/[0.06] hover:bg-stone-200 dark:hover:bg-white/10 text-xs font-semibold text-stone-700 dark:text-stone-200 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Serie
                    </button>
                    {exLog.sets.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeLastSet(exLog.uid)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-stone-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => startRest(exLog.restSec)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-300 text-xs font-semibold cursor-pointer"
                  >
                    <Timer className="w-3.5 h-3.5" />
                    Descanso ({exLog.restSec}s)
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
