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
  Sparkles,
  CheckCircle2,
  Zap,
  BookOpen,
  ClipboardList,
} from 'lucide-react';
import type {
  ActiveWorkout,
  DayOfWeek,
  Exercise,
  Routine,
  WeightUnit,
  WorkoutLog,
} from '../types';
import { MUSCLE_GROUP_MAP } from '../data/constants';
import { JOINT_MOBILITY_ITEMS } from '../data/mobilityData';
import { formatDuration, playRestTimerBeep } from '../utils/storage';
import { ExerciseMedia } from './ExerciseMedia';

interface WorkoutModeViewProps {
  activeWorkout: ActiveWorkout | null;
  routines: Routine[];
  exerciseMap: Map<string, Exercise>;
  animateGifs: boolean;
  onStartRoutine: (routine: Routine) => void;
  onUpdateActiveWorkout: (workout: ActiveWorkout) => void;
  onFinishWorkout: (log: WorkoutLog) => void;
  onCancelWorkout: () => void;
  onSelectExercise: (ex: Exercise) => void;
  onGoTracker: () => void;
  onGoRoutines: () => void;
}

function getTodayDayId(): DayOfWeek {
  const map: DayOfWeek[] = ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'];
  return map[new Date().getDay()];
}

const CONFETTI_COLORS = [
  '#F97316',
  '#EC4899',
  '#14B8A6',
  '#FACC15',
  '#38BDF8',
  '#A855F7',
  '#84CC16',
];

export const WorkoutModeView: React.FC<WorkoutModeViewProps> = ({
  activeWorkout,
  routines,
  exerciseMap,
  animateGifs,
  onStartRoutine,
  onUpdateActiveWorkout,
  onFinishWorkout,
  onCancelWorkout,
  onSelectExercise,
  onGoTracker,
  onGoRoutines,
}) => {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [restRemaining, setRestRemaining] = useState<number>(0);
  const [restTotal, setRestTotal] = useState<number>(90);
  const [completedSummary, setCompletedSummary] = useState<WorkoutLog | null>(null);
  // Track exercises the user manually re-expanded even after completing all sets
  const [forceExpandedUids, setForceExpandedUids] = useState<Set<string>>(new Set());
  const [forceExpandMobility, setForceExpandMobility] = useState(false);

  const mobilityTitleMap = useMemo(
    () => new Map(JOINT_MOBILITY_ITEMS.map((m) => [m.exerciseId, m.titleEs])),
    []
  );

  useEffect(() => {
    if (!activeWorkout) {
      setElapsedSec(0);
      setForceExpandedUids(new Set());
      setForceExpandMobility(false);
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
      const unit: WeightUnit = ex.weightUnit || 'kg';
      for (const s of ex.sets) {
        totalSets += 1;
        if (s.completed) {
          doneSets += 1;
          if (unit === 'kg') {
            volumeKg += (s.weightKg || 0) * (s.reps || 0);
          }
        }
      }
    }
    const mobList = activeWorkout.mobility || [];
    const mobTotal = mobList.length;
    const mobDone = mobList.filter((m) => m.completed).length;
    return { totalSets, doneSets, volumeKg, mobDone, mobTotal };
  }, [activeWorkout]);

  const startRest = (seconds: number) => {
    if (seconds <= 0) return;
    setRestTotal(seconds);
    setRestRemaining(seconds);
  };

  const toggleMobilityCheck = (uid: string) => {
    if (!activeWorkout) return;
    const nextMob = (activeWorkout.mobility || []).map((m) =>
      m.uid === uid ? { ...m, completed: !m.completed } : m
    );
    const allMobDone = nextMob.length > 0 && nextMob.every((m) => m.completed);
    if (allMobDone) setForceExpandMobility(false);
    onUpdateActiveWorkout({ ...activeWorkout, mobility: nextMob });
  };

  const toggleSet = (exUid: string, setIdx: number) => {
    if (!activeWorkout) return;
    let triggeredRest: number | null = null;
    let becameAllDone = false;

    const updated: ActiveWorkout = {
      ...activeWorkout,
      exercises: activeWorkout.exercises.map((ex) => {
        if (ex.uid !== exUid) return ex;
        const nextSets = ex.sets.map((s, idx) => {
          if (idx !== setIdx) return s;
          const nextCompleted = !s.completed;
          if (nextCompleted && ex.restSec > 0) triggeredRest = ex.restSec;
          return { ...s, completed: nextCompleted };
        });
        if (nextSets.every((s) => s.completed)) {
          becameAllDone = true;
        }
        return { ...ex, sets: nextSets };
      }),
    };

    if (becameAllDone) {
      // Automatically collapse the completed exercise
      setForceExpandedUids((prev) => {
        const next = new Set(prev);
        next.delete(exUid);
        return next;
      });
    }

    onUpdateActiveWorkout(updated);
    if (triggeredRest !== null && triggeredRest > 0) {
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

  const toggleExerciseUnit = (exUid: string, unit: WeightUnit) => {
    if (!activeWorkout) return;
    onUpdateActiveWorkout({
      ...activeWorkout,
      exercises: activeWorkout.exercises.map((ex) =>
        ex.uid === exUid ? { ...ex, weightUnit: unit } : ex
      ),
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
              weightKg: last ? last.weightKg : 10,
              reps: last ? last.reps : 12,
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

  const toggleForceExpand = (uid: string) => {
    setForceExpandedUids((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      return next;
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

  // ==================== VISUAL VICTORY CELEBRATION ====================
  if (completedSummary && !activeWorkout) {
    return (
      <div className="max-w-xl mx-auto py-4 sm:py-8">
        <div className="relative overflow-hidden rounded-3xl theme-card border-2 theme-accent-border p-7 sm:p-9 text-center shadow-2xl space-y-6">
          {/* Animated Confetti Particles */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
            {Array.from({ length: 22 }).map((_, i) => (
              <span
                key={i}
                className="confetti-piece absolute top-0 rounded-sm"
                style={{
                  left: `${(i * 4.7) % 98}%`,
                  width: i % 2 === 0 ? '8px' : '11px',
                  height: i % 3 === 0 ? '8px' : '5px',
                  backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                  animationDelay: `${(i % 7) * 0.25}s`,
                  animationDuration: `${2.2 + (i % 4) * 0.35}s`,
                }}
              />
            ))}
          </div>

          <div className="relative space-y-6">
            <div className="animate-trophy-pop w-20 h-20 rounded-3xl theme-accent-btn flex items-center justify-center mx-auto shadow-xl">
              <Trophy className="w-10 h-10" />
            </div>

            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full theme-accent-soft border text-xs font-extrabold uppercase tracking-wider theme-accent-text">
                <Sparkles className="w-3.5 h-3.5" />
                ¡Entrenamiento Completado!
              </div>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl theme-text">
                {completedSummary.routineName}
              </h2>
              <p className="text-sm theme-muted">
                ¡Excelente trabajo! Tus marcas y el resumen quedaron guardados en Registro.
              </p>
            </div>

            {/* Visual Stats */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-2xl theme-soft border">
                <p className="text-[11px] font-semibold theme-muted">Duración</p>
                <p className="font-display font-extrabold text-xl theme-text tabular-nums mt-0.5">
                  {formatDuration(completedSummary.durationSec)}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl theme-soft border">
                <p className="text-[11px] font-semibold theme-muted">Series</p>
                <p className="font-display font-extrabold text-xl theme-accent-text tabular-nums mt-0.5">
                  {completedSummary.totalSets}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl theme-soft border">
                <p className="text-[11px] font-semibold theme-muted">Volumen</p>
                <p className="font-display font-extrabold text-xl theme-text tabular-nums mt-0.5">
                  {completedSummary.totalVolumeKg.toLocaleString('es-AR')} kg
                </p>
              </div>
            </div>

            {completedSummary.muscleGroups.length > 0 && (
              <div className="flex flex-wrap justify-center gap-1.5">
                {completedSummary.muscleGroups.map((g) => (
                  <span
                    key={g}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${MUSCLE_GROUP_MAP[g].badgeClass}`}
                  >
                    {MUSCLE_GROUP_MAP[g].shortLabel}
                  </span>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setCompletedSummary(null);
                  onGoTracker();
                }}
                className="w-full py-3 px-4 rounded-2xl theme-soft border theme-text font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <ClipboardList className="w-4 h-4 theme-accent-text" />
                Ver mi Registro
              </button>
              <button
                type="button"
                onClick={() => {
                  setCompletedSummary(null);
                  onGoRoutines();
                }}
                className="w-full py-3 px-4 rounded-2xl theme-accent-btn font-bold text-sm shadow-lg cursor-pointer"
              >
                Volver a Rutinas
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== LAUNCHER WHEN NO ACTIVE SESSION ====================
  if (!activeWorkout) {
    const todayId = getTodayDayId();
    const todayRoutines = routines.filter((r) => !r.isTemporary && r.days.includes(todayId));
    const otherRoutines = routines.filter((r) => !todayRoutines.includes(r));

    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl theme-text">
            Modo Entrenamiento
          </h1>
          <p className="text-sm theme-muted mt-0.5">
            Todos los GIFs visibles de una, los ejercicios completados se minimizan solos y tus marcas se guardan automáticamente.
          </p>
        </div>

        {todayRoutines.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider theme-accent-text">
              <Flame className="w-4 h-4" />
              Programado para hoy
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {todayRoutines.map((routine) => (
                <div
                  key={routine.id}
                  className="p-5 rounded-3xl theme-hero text-white border border-white/15 shadow-xl flex flex-col gap-4"
                >
                  <div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-bold mb-2">
                      <Calendar className="w-3 h-3" />
                      Hoy
                    </span>
                    <h3 className="font-display font-bold text-xl">{routine.name}</h3>
                    <p className="text-xs text-white/75 mt-1">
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
                    className="w-full py-3 px-4 rounded-2xl theme-accent-btn disabled:opacity-40 font-bold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer"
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
          <h2 className="text-xs font-bold uppercase tracking-wider theme-muted">
            Todas tus rutinas
          </h2>
          {routines.length === 0 ? (
            <div className="p-8 rounded-3xl theme-card border text-center space-y-2">
              <Dumbbell className="w-8 h-8 theme-muted mx-auto" />
              <p className="text-sm font-semibold theme-text">
                Creá o cargá una rutina en &ldquo;Rutinas&rdquo; para comenzar a entrenar.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(todayRoutines.length > 0 ? otherRoutines : routines).map((routine) => (
                <div
                  key={routine.id}
                  className="p-5 rounded-3xl theme-card border flex flex-col gap-4"
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className="w-3 h-3 rounded-full mt-1.5 shrink-0"
                      style={{ backgroundColor: routine.color }}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="font-bold text-base theme-text leading-snug">
                          {routine.name}
                        </h3>
                        {routine.isTemporary && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-600 dark:text-amber-300">
                            <Zap className="w-2.5 h-2.5" />
                            Temporal
                          </span>
                        )}
                      </div>
                      <p className="text-xs theme-muted mt-1">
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
                    className="mt-auto w-full py-2.5 px-4 rounded-xl theme-accent-btn disabled:opacity-40 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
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

  // ==================== ACTIVE WORKOUT COCKPIT ====================
  const totalWorkUnits = stats.totalSets + stats.mobTotal;
  const doneWorkUnits = stats.doneSets + stats.mobDone;
  const progressPct =
    totalWorkUnits > 0 ? Math.round((doneWorkUnits / totalWorkUnits) * 100) : 0;

  const allMobilityDone = stats.mobTotal > 0 && stats.mobDone === stats.mobTotal;
  const isMobilityCollapsed = allMobilityDone && !forceExpandMobility;

  return (
    <div className="space-y-5 pb-6">
      {/* Sticky HUD */}
      <div className="sticky top-16 lg:top-20 z-30 rounded-3xl theme-hero border border-white/15 p-4 sm:p-5 text-white shadow-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent)] animate-pulse-ring" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-white/80">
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
              className="p-2.5 rounded-xl bg-white/10 hover:bg-rose-500/30 text-white/80 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleFinish}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl theme-accent-btn font-bold text-xs sm:text-sm shadow-lg cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              Finalizar
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="py-2 px-2.5 rounded-xl bg-white/10">
            <p className="text-[10px] uppercase tracking-wider text-white/70 font-semibold">
              Tiempo
            </p>
            <p className="font-display font-bold text-sm sm:text-base tabular-nums">
              {formatDuration(elapsedSec)}
            </p>
          </div>
          <div className="py-2 px-2.5 rounded-xl bg-white/10">
            <p className="text-[10px] uppercase tracking-wider text-white/70 font-semibold">
              Progreso
            </p>
            <p className="font-display font-bold text-sm sm:text-base tabular-nums">
              {doneWorkUnits}/{totalWorkUnits} ({progressPct}%)
            </p>
          </div>
          <div className="py-2 px-2.5 rounded-xl bg-white/10">
            <p className="text-[10px] uppercase tracking-wider text-white/70 font-semibold">
              Volumen
            </p>
            <p className="font-display font-bold text-sm sm:text-base tabular-nums">
              {Math.round(stats.volumeKg).toLocaleString('es-AR')} kg
            </p>
          </div>
        </div>

        <div className="h-2 w-full rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${progressPct}%`,
              backgroundImage: 'linear-gradient(90deg, var(--accent), var(--accent-2))',
            }}
          />
        </div>

        {restRemaining > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/15">
            <div className="flex items-center gap-2">
              <Timer className="w-4 h-4 text-amber-300 animate-pulse" />
              <span className="text-xs font-semibold text-amber-200">Descanso:</span>
              <span className="font-display font-bold text-lg text-white tabular-nums">
                {formatDuration(restRemaining)}
              </span>
              <span className="text-[11px] text-white/70 tabular-nums">
                / {formatDuration(restTotal)}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRestRemaining((r) => Math.max(5, r - 15))}
                className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
              >
                -15s
              </button>
              <button
                type="button"
                onClick={() => {
                  setRestRemaining((r) => r + 15);
                  setRestTotal((t) => Math.max(t, restRemaining + 15));
                }}
                className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
              >
                +15s
              </button>
              <button
                type="button"
                onClick={() => setRestRemaining(0)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400/25 text-amber-200 hover:bg-amber-400/35 text-xs font-bold cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
                Saltar
              </button>
            </div>
          </div>
        )}
      </div>

      {/* PHASE 1: JOINT MOBILITY CHECKLIST (GIFs visible immediately, auto-collapses when all done) */}
      {activeWorkout.mobility && activeWorkout.mobility.length > 0 && (
        <section className="rounded-3xl theme-card border border-teal-500/35 overflow-hidden">
          <div className="px-4 py-3.5 bg-teal-500/10 border-b border-teal-500/20 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {allMobilityDone ? (
                <CheckCircle2 className="w-5 h-5 text-teal-500 shrink-0" />
              ) : (
                <Activity className="w-4 h-4 text-teal-500 shrink-0" />
              )}
              <h2 className="font-display font-bold text-sm sm:text-base theme-text truncate">
                {allMobilityDone
                  ? `Movilidad Articular completada (${stats.mobDone}/${stats.mobTotal})`
                  : `Fase 1 · Movilidad Articular (${stats.mobDone}/${stats.mobTotal})`}
              </h2>
            </div>

            {allMobilityDone && (
              <button
                type="button"
                onClick={() => setForceExpandMobility((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-500/15 text-teal-600 dark:text-teal-300 text-xs font-bold shrink-0 cursor-pointer"
              >
                {isMobilityCollapsed ? 'Expandir' : 'Minimizar'}
                {isMobilityCollapsed ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronUp className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>

          {!isMobilityCollapsed && (
            <div className="p-3.5 grid grid-cols-1 md:grid-cols-2 gap-3">
              {activeWorkout.mobility.map((mob) => {
                const ex = exerciseMap.get(mob.exerciseId);
                if (!ex) return null;
                const title = mobilityTitleMap.get(mob.exerciseId) || ex.nameEs;

                return (
                  <div
                    key={mob.uid}
                    className={`p-3 rounded-2xl border flex items-center gap-3 transition-all ${
                      mob.completed
                        ? 'bg-teal-500/10 border-teal-500/40 opacity-75'
                        : 'theme-soft'
                    }`}
                  >
                    {/* Instant visible GIF */}
                    <ExerciseMedia
                      imgPath={ex.img}
                      gifPath={ex.gif}
                      alt={title}
                      animate={animateGifs && !mob.completed}
                      size="sm"
                      className="w-20 h-20 shrink-0"
                    />

                    <div className="min-w-0 flex-1 space-y-1">
                      <p
                        className={`font-bold text-sm leading-snug ${
                          mob.completed ? 'line-through theme-muted' : 'theme-text'
                        }`}
                      >
                        {title}
                      </p>
                      <p className="text-xs font-semibold text-teal-600 dark:text-teal-400">
                        {mob.prescription}
                      </p>
                      <button
                        type="button"
                        onClick={() => onSelectExercise({ ...ex, nameEs: title })}
                        className="text-[11px] font-semibold theme-muted hover:text-teal-500 cursor-pointer"
                      >
                        Ver pasos →
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleMobilityCheck(mob.uid)}
                      aria-label={`Completar ${title}`}
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                        mob.completed
                          ? 'bg-teal-500 text-stone-950'
                          : 'theme-card border theme-muted'
                      }`}
                    >
                      <Check className="w-5 h-5 stroke-[2.5]" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* PHASE 2: STRENGTH EXERCISES (GIF visible immediately, auto-collapses when all sets done!) */}
      <div className="space-y-4">
        {activeWorkout.exercises.map((exLog, exIdx) => {
          const ex = exerciseMap.get(exLog.exerciseId);
          if (!ex) return null;

          const doneCount = exLog.sets.filter((s) => s.completed).length;
          const allDone = exLog.sets.length > 0 && doneCount === exLog.sets.length;
          const isCollapsed = allDone && !forceExpandedUids.has(exLog.uid);
          const unit: WeightUnit = exLog.weightUnit || 'kg';

          // Minimized completed state
          if (isCollapsed) {
            return (
              <div
                key={exLog.uid}
                className="p-3.5 sm:p-4 rounded-2xl theme-card border border-emerald-500/40 bg-emerald-500/[0.06] flex items-center justify-between gap-3 transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500 text-stone-950 flex items-center justify-center shrink-0">
                    <Check className="w-5 h-5 stroke-[2.75]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      Ejercicio {exIdx + 1} · Completado ({doneCount}/{exLog.sets.length} series)
                    </p>
                    <h3 className="font-bold text-sm sm:text-base theme-text truncate">
                      {ex.nameEs}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleForceExpand(exLog.uid)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl theme-soft border text-xs font-bold theme-text shrink-0 cursor-pointer"
                >
                  <span>Expandir</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          }

          return (
            <div
              key={exLog.uid}
              className={`rounded-3xl theme-card border transition-all overflow-hidden ${
                allDone ? 'border-emerald-500/50' : ''
              }`}
            >
              {/* Top Showcase: Instant Animated GIF + Exercise Title & Info */}
              <div className="p-4 sm:p-5 border-b theme-border flex flex-col sm:flex-row items-center sm:items-start gap-4">
                <ExerciseMedia
                  imgPath={ex.img}
                  gifPath={ex.gif}
                  alt={ex.nameEs}
                  animate={animateGifs}
                  showGifBadge
                  size="md"
                  className="w-36 h-36 sm:w-32 sm:h-32 shrink-0 shadow-sm"
                />

                <div className="flex-1 min-w-0 w-full space-y-2 text-center sm:text-left">
                  <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider theme-accent-text">
                      Ejercicio {exIdx + 1} · {MUSCLE_GROUP_MAP[ex.group].shortLabel}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectExercise(ex)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg theme-soft border text-[11px] font-bold theme-text cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5 theme-accent-text" />
                        Ver pasos
                      </button>

                      {allDone && (
                        <button
                          type="button"
                          onClick={() => toggleForceExpand(exLog.uid)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold cursor-pointer"
                        >
                          Minimizar
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <h3 className="font-display font-bold text-lg sm:text-xl theme-text leading-snug">
                    {ex.nameEs}
                  </h3>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs theme-muted">
                    <span>{ex.targetEs}</span>
                    <span>·</span>
                    <span>{ex.equipmentEs}</span>
                    <span>·</span>
                    <span>
                      {exLog.restSec > 0 ? `Descanso ${exLog.restSec}s` : 'Sin descanso'}
                    </span>
                  </div>

                  {/* Quick Unit Toggle (kg / ladrillos) */}
                  <div className="flex items-center justify-center sm:justify-start gap-2 pt-1">
                    <span className="text-[11px] font-semibold theme-muted">Medir carga en:</span>
                    <div className="inline-grid grid-cols-2 p-0.5 rounded-lg theme-soft border">
                      <button
                        type="button"
                        onClick={() => toggleExerciseUnit(exLog.uid, 'kg')}
                        className={`px-2.5 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                          unit === 'kg' ? 'theme-accent-solid' : 'theme-muted'
                        }`}
                      >
                        kg
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleExerciseUnit(exLog.uid, 'ladrillos')}
                        className={`px-2.5 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                          unit === 'ladrillos' ? 'theme-accent-solid' : 'theme-muted'
                        }`}
                      >
                        Ladrillos
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Set Rows */}
              <div className="p-4 space-y-2">
                <div className="grid grid-cols-12 gap-2 px-1 text-[10px] font-bold uppercase tracking-wider theme-muted">
                  <span className="col-span-2 text-center">Serie</span>
                  <span className="col-span-4 text-center">
                    {unit === 'ladrillos' ? 'Ladrillos' : 'Peso (kg)'}
                  </span>
                  <span className="col-span-4 text-center">Reps</span>
                  <span className="col-span-2 text-center">Listo</span>
                </div>

                {exLog.sets.map((set, sIdx) => (
                  <div
                    key={set.setNumber}
                    className={`grid grid-cols-12 gap-2 items-center p-1.5 rounded-xl transition-colors ${
                      set.completed ? 'theme-accent-soft border' : 'theme-soft'
                    }`}
                  >
                    <span className="col-span-2 text-center text-xs font-bold tabular-nums theme-muted">
                      #{set.setNumber}
                    </span>

                    <div className="col-span-4">
                      <input
                        type="number"
                        min={0}
                        step={unit === 'ladrillos' ? 1 : 2.5}
                        value={set.weightKg}
                        onChange={(e) =>
                          updateSetField(exLog.uid, sIdx, 'weightKg', Number(e.target.value))
                        }
                        className="w-full text-center py-2 px-2 rounded-lg theme-card border text-sm font-bold tabular-nums focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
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
                        className="w-full text-center py-2 px-2 rounded-lg theme-card border text-sm font-bold tabular-nums focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                      />
                    </div>

                    <div className="col-span-2 flex justify-center">
                      <button
                        type="button"
                        onClick={() => toggleSet(exLog.uid, sIdx)}
                        aria-label={`Marcar serie ${set.setNumber}`}
                        className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                          set.completed
                            ? 'theme-accent-solid shadow-sm'
                            : 'theme-card border theme-muted hover:opacity-80'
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
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg theme-soft border text-xs font-semibold theme-text cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Serie
                    </button>
                    {exLog.sets.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeLastSet(exLog.uid)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold theme-muted hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => startRest(exLog.restSec > 0 ? exLog.restSec : 60)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-300 text-xs font-semibold cursor-pointer"
                  >
                    <Timer className="w-3.5 h-3.5" />
                    {exLog.restSec > 0 ? `Descanso (${exLog.restSec}s)` : 'Descanso +60s'}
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
