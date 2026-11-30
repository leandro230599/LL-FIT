import React, { useState, useEffect, useMemo } from 'react';
import {
  Compass,
  Activity,
  CalendarRange,
  Flame,
  ClipboardList,
  Sun,
  Moon,
  CheckCircle2,
  Play,
} from 'lucide-react';
import type {
  ActiveWorkout,
  AppTab,
  BodyWeightEntry,
  DayOfWeek,
  Exercise,
  Routine,
  RoutineExercise,
  RoutineMobilityItem,
  SplitRecommendation,
  WeightEntry,
  WorkoutLog,
} from './types';
import { ROUTINE_COLORS } from './data/constants';
import {
  calculateEstimated1RM,
  loadActiveWorkout,
  loadBodyWeightEntries,
  loadFavorites,
  loadHistory,
  loadRoutines,
  loadTheme,
  loadWeightEntries,
  saveActiveWorkout,
  saveBodyWeightEntries,
  saveFavorites,
  saveHistory,
  saveRoutines,
  saveTheme,
  saveWeightEntries,
} from './utils/storage';
import { ExploreView } from './components/ExploreView';
import { MobilityView } from './components/MobilityView';
import { RoutinesView } from './components/RoutinesView';
import { WorkoutModeView } from './components/WorkoutModeView';
import { WeightTrackerView } from './components/WeightTrackerView';
import { ExerciseDetailModal } from './components/ExerciseDetailModal';
import { AddToRoutineModal } from './components/AddToRoutineModal';

const NAV_ITEMS: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'explore', label: 'Explorar', icon: Compass },
  { id: 'mobility', label: 'Movilidad', icon: Activity },
  { id: 'routines', label: 'Rutinas', icon: CalendarRange },
  { id: 'workout', label: 'Entrenar', icon: Flame },
  { id: 'tracker', label: 'Registro', icon: ClipboardList },
];

export default function App() {
  const [tab, setTab] = useState<AppTab>('explore');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => loadTheme());
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);

  const [routines, setRoutines] = useState<Routine[]>(() => loadRoutines());
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavorites());
  const [history, setHistory] = useState<WorkoutLog[]>(() => loadHistory());
  const [weightEntries, setWeightEntries] = useState<WeightEntry[]>(() => loadWeightEntries());
  const [bodyWeightEntries, setBodyWeightEntries] = useState<BodyWeightEntry[]>(() =>
    loadBodyWeightEntries()
  );
  const [activeWorkout, setActiveWorkout] = useState<ActiveWorkout | null>(() =>
    loadActiveWorkout()
  );

  const [detailExercise, setDetailExercise] = useState<Exercise | null>(null);
  const [addTarget, setAddTarget] = useState<{
    exercise: Exercise;
    mode: 'exercise' | 'mobility';
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [tab]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    let active = true;
    fetch('/data/exercises.json')
      .then((res) => res.json())
      .then((data: Exercise[]) => {
        if (active) {
          setExercises(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => saveRoutines(routines), [routines]);
  useEffect(() => saveFavorites(favoriteIds), [favoriteIds]);
  useEffect(() => saveHistory(history), [history]);
  useEffect(() => saveWeightEntries(weightEntries), [weightEntries]);
  useEffect(() => saveBodyWeightEntries(bodyWeightEntries), [bodyWeightEntries]);
  useEffect(() => saveActiveWorkout(activeWorkout), [activeWorkout]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const exerciseMap = useMemo(() => {
    const map = new Map<string, Exercise>();
    exercises.forEach((e) => map.set(e.id, e));
    return map;
  }, [exercises]);

  const favoritesSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const toggleFavorite = (id: string) => {
    setFavoriteIds((prev) => {
      const exists = prev.includes(id);
      if (exists) {
        showToast('Quitado de favoritos');
        return prev.filter((item) => item !== id);
      }
      showToast('Guardado en favoritos');
      return [id, ...prev];
    });
  };

  const handleAddExerciseToRoutine = (
    routineId: string,
    config: Omit<RoutineExercise, 'uid'>
  ) => {
    const newItem: RoutineExercise = {
      ...config,
      uid: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setRoutines((prev) =>
      prev.map((r) =>
        r.id === routineId ? { ...r, exercises: [...r.exercises, newItem] } : r
      )
    );
    const target = routines.find((r) => r.id === routineId);
    showToast(`Ejercicio agregado a "${target?.name || 'tu rutina'}"`);
  };

  const handleAddMobilityToRoutine = (
    routineId: string,
    config: Omit<RoutineMobilityItem, 'uid'>
  ) => {
    const newItem: RoutineMobilityItem = {
      ...config,
      uid: `mob-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setRoutines((prev) =>
      prev.map((r) =>
        r.id === routineId ? { ...r, mobility: [...(r.mobility || []), newItem] } : r
      )
    );
    const target = routines.find((r) => r.id === routineId);
    showToast(`Movilidad agregada a "${target?.name || 'tu rutina'}"`);
  };

  const handleCreateRoutineAndAdd = (
    routineName: string,
    payload:
      | { kind: 'exercise'; config: Omit<RoutineExercise, 'uid'> }
      | { kind: 'mobility'; config: Omit<RoutineMobilityItem, 'uid'> }
  ) => {
    const newRoutine: Routine = {
      id: `rut-${Date.now()}`,
      name: routineName,
      description: '',
      days: [],
      color: ROUTINE_COLORS[routines.length % ROUTINE_COLORS.length],
      mobility:
        payload.kind === 'mobility'
          ? [{ ...payload.config, uid: `mob-${Date.now()}` }]
          : [],
      exercises:
        payload.kind === 'exercise'
          ? [{ ...payload.config, uid: `ex-${Date.now()}` }]
          : [],
      createdAt: new Date().toISOString(),
    };
    setRoutines((prev) => [newRoutine, ...prev]);
    showToast(`Rutina "${routineName}" creada`);
  };

  const handleCreateRoutine = (
    name: string,
    description: string,
    days: DayOfWeek[],
    color: string
  ) => {
    const created: Routine = {
      id: `rut-${Date.now()}`,
      name,
      description,
      days,
      color,
      mobility: [],
      exercises: [],
      createdAt: new Date().toISOString(),
    };
    setRoutines((prev) => [created, ...prev]);
    showToast(`Rutina "${name}" creada`);
  };

  const handleUpdateRoutine = (updated: Routine) => {
    setRoutines((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  };

  const handleDeleteRoutine = (id: string) => {
    setRoutines((prev) => prev.filter((r) => r.id !== id));
    showToast('Rutina eliminada');
  };

  const handleDuplicateRoutine = (routine: Routine) => {
    const copy: Routine = {
      ...routine,
      id: `rut-${Date.now()}`,
      name: `${routine.name} (Copia)`,
      mobility: (routine.mobility || []).map((m, idx) => ({
        ...m,
        uid: `mob-${Date.now()}-${idx}`,
      })),
      exercises: routine.exercises.map((e, idx) => ({
        ...e,
        uid: `ex-${Date.now()}-${idx}`,
      })),
      createdAt: new Date().toISOString(),
    };
    setRoutines((prev) => [copy, ...prev]);
    showToast('Rutina duplicada');
  };

  const handleApplySplit = (split: SplitRecommendation) => {
    const now = new Date().toISOString();
    const stamped: Routine[] = split.routines.map((r, rIdx) => ({
      ...r,
      id: `split-${Date.now()}-${rIdx}`,
      createdAt: now,
      mobility: (r.mobility || []).map((m, mIdx) => ({
        ...m,
        uid: `mob-${Date.now()}-${rIdx}-${mIdx}`,
      })),
      exercises: r.exercises.map((e, eIdx) => ({
        ...e,
        uid: `ex-${Date.now()}-${rIdx}-${eIdx}`,
      })),
    }));
    setRoutines((prev) => [...stamped, ...prev]);
    showToast(`Plan "${split.name}" aplicado a tus rutinas`);
  };

  const handleImportRoutines = (imported: Routine[]) => {
    const valid = imported.filter(
      (r) => r && typeof r.name === 'string' && Array.isArray(r.exercises)
    );
    if (valid.length === 0) return;
    setRoutines((prev) => [...valid, ...prev]);
    showToast(`${valid.length} rutina(s) importada(s)`);
  };

  const handleStartWorkout = (routine: Routine) => {
    const session: ActiveWorkout = {
      id: `session-${Date.now()}`,
      routineId: routine.id,
      routineName: routine.name,
      startedAt: Date.now(),
      mobility: (routine.mobility || []).map((m) => ({
        uid: m.uid,
        exerciseId: m.exerciseId,
        prescription: m.prescription,
        completed: false,
      })),
      exercises: routine.exercises.map((item) => {
        const parsedReps = parseInt(item.reps, 10);
        const defaultReps = Number.isFinite(parsedReps) && parsedReps > 0 ? parsedReps : 10;
        return {
          uid: item.uid,
          exerciseId: item.exerciseId,
          restSec: item.restSec,
          sets: Array.from({ length: item.sets }, (_, i) => ({
            setNumber: i + 1,
            weightKg: item.weightKg,
            reps: defaultReps,
            completed: false,
          })),
        };
      }),
    };
    setActiveWorkout(session);
    setTab('workout');
  };

  const handleFinishWorkout = (log: WorkoutLog) => {
    if (activeWorkout) {
      const today = new Date().toISOString().slice(0, 10);
      const autoEntries: WeightEntry[] = [];
      activeWorkout.exercises.forEach((exLog, idx) => {
        const doneSets = exLog.sets.filter((s) => s.completed && s.weightKg > 0);
        if (doneSets.length === 0) return;
        const bestSet = doneSets.reduce((best, cur) =>
          calculateEstimated1RM(cur.weightKg, cur.reps) >=
          calculateEstimated1RM(best.weightKg, best.reps)
            ? cur
            : best
        );
        autoEntries.push({
          id: `w-auto-${Date.now()}-${idx}`,
          exerciseId: exLog.exerciseId,
          date: today,
          weightKg: bestSet.weightKg,
          reps: bestSet.reps,
          sets: doneSets.length,
          notes: `Registrado desde: ${activeWorkout.routineName}`,
          estimated1RM: calculateEstimated1RM(bestSet.weightKg, bestSet.reps),
        });
      });

      if (autoEntries.length > 0) {
        setWeightEntries((prev) => [...autoEntries, ...prev]);
      }
    }

    setHistory((prev) => [log, ...prev]);
    setActiveWorkout(null);
    showToast('¡Entrenamiento y marcas guardados en Registro!');
  };

  const handleCancelWorkout = () => {
    setActiveWorkout(null);
    showToast('Sesión cancelada');
  };

  const handleAddWeightEntry = (entry: Omit<WeightEntry, 'id' | 'estimated1RM'>) => {
    const newEntry: WeightEntry = {
      ...entry,
      id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      estimated1RM: calculateEstimated1RM(entry.weightKg, entry.reps),
    };
    setWeightEntries((prev) => [newEntry, ...prev]);
    showToast(`Marca guardada: ${entry.weightKg} kg × ${entry.reps}`);
  };

  const handleDeleteWeightEntry = (id: string) => {
    setWeightEntries((prev) => prev.filter((e) => e.id !== id));
    showToast('Marca eliminada');
  };

  const handleAddBodyWeight = (entry: Omit<BodyWeightEntry, 'id'>) => {
    const created: BodyWeightEntry = {
      ...entry,
      id: `bw-${Date.now()}`,
    };
    setBodyWeightEntries((prev) => [created, ...prev]);
    showToast(`Peso corporal registrado: ${entry.weightKg} kg`);
  };

  const handleDeleteBodyWeight = (id: string) => {
    setBodyWeightEntries((prev) => prev.filter((e) => e.id !== id));
    showToast('Registro corporal eliminado');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F4F0] dark:bg-[#0C0A09] text-stone-900 dark:text-stone-100">
      {/* Unified Top Glass Header (Desktop Pill Nav + Mobile Compact Header) */}
      <header className="sticky top-0 z-40 bg-[#F6F4F0]/85 dark:bg-[#0C0A09]/85 backdrop-blur-xl border-b border-stone-200/80 dark:border-white/[0.07]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => setTab('explore')}
            className="flex items-center gap-2.5 text-left group cursor-pointer shrink-0"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center shadow-lg shadow-orange-500/25 font-display font-extrabold text-sm tracking-tight group-hover:scale-105 transition-transform">
              LL
            </div>
            <div>
              <span className="font-display font-extrabold text-lg sm:text-xl tracking-tight text-stone-900 dark:text-white block leading-none">
                LL <span className="text-orange-500">FIT</span>
              </span>
              <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-widest text-stone-400">
                Training Studio
              </span>
            </div>
          </button>

          {/* Desktop Center Floating Pill Navigation */}
          <nav
            aria-label="Navegación principal"
            className="hidden lg:flex items-center gap-1 p-1 rounded-2xl bg-stone-200/75 dark:bg-[#171412] border border-stone-300/60 dark:border-white/[0.07]"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              const isMobility = item.id === 'mobility';
              const hasLiveSession = item.id === 'workout' && activeWorkout !== null;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`relative inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                    active
                      ? isMobility
                        ? 'bg-teal-500 text-stone-950 shadow-md shadow-teal-500/20'
                        : 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/25'
                      : 'text-stone-600 dark:text-stone-300 hover:text-stone-950 dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  {hasLiveSession && (
                    <span
                      className={`w-2 h-2 rounded-full ${
                        active ? 'bg-white' : 'bg-orange-500 animate-pulse'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {activeWorkout && tab !== 'workout' && (
              <button
                type="button"
                onClick={() => setTab('workout')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xs font-bold shadow-md shadow-orange-500/25 cursor-pointer"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>En curso</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label="Cambiar tema"
              className="inline-flex items-center gap-2 h-9 px-3 rounded-xl bg-white dark:bg-[#171412] border border-stone-200 dark:border-white/10 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:border-orange-500/40 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span className="hidden sm:inline">Claro</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-orange-500" />
                  <span className="hidden sm:inline">Oscuro</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 pb-28 lg:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
          {tab === 'explore' && (
            <ExploreView
              exercises={exercises}
              loading={loading}
              favorites={favoritesSet}
              onSelectExercise={setDetailExercise}
              onToggleFavorite={toggleFavorite}
              onAddToRoutine={(ex) => setAddTarget({ exercise: ex, mode: 'exercise' })}
            />
          )}

          {tab === 'mobility' && (
            <MobilityView
              exerciseMap={exerciseMap}
              onSelectExercise={setDetailExercise}
              onAddToRoutine={(ex) => setAddTarget({ exercise: ex, mode: 'mobility' })}
            />
          )}

          {tab === 'routines' && (
            <RoutinesView
              routines={routines}
              exerciseMap={exerciseMap}
              onCreateRoutine={handleCreateRoutine}
              onUpdateRoutine={handleUpdateRoutine}
              onDeleteRoutine={handleDeleteRoutine}
              onDuplicateRoutine={handleDuplicateRoutine}
              onApplySplit={handleApplySplit}
              onImportRoutines={handleImportRoutines}
              onStartWorkout={handleStartWorkout}
              onSelectExercise={setDetailExercise}
              onGoExplore={() => setTab('explore')}
            />
          )}

          {tab === 'workout' && (
            <WorkoutModeView
              activeWorkout={activeWorkout}
              routines={routines}
              exerciseMap={exerciseMap}
              onStartRoutine={handleStartWorkout}
              onUpdateActiveWorkout={setActiveWorkout}
              onFinishWorkout={handleFinishWorkout}
              onCancelWorkout={handleCancelWorkout}
              onSelectExercise={setDetailExercise}
            />
          )}

          {tab === 'tracker' && (
            <WeightTrackerView
              exercises={exercises}
              exerciseMap={exerciseMap}
              weightEntries={weightEntries}
              bodyWeightEntries={bodyWeightEntries}
              history={history}
              favorites={favoritesSet}
              onAddWeightEntry={handleAddWeightEntry}
              onDeleteWeightEntry={handleDeleteWeightEntry}
              onAddBodyWeight={handleAddBodyWeight}
              onDeleteBodyWeight={handleDeleteBodyWeight}
              onDeleteWorkoutLog={(id) => {
                setHistory((prev) => prev.filter((l) => l.id !== id));
                showToast('Sesión eliminada');
              }}
              onSelectExercise={setDetailExercise}
              onToggleFavorite={toggleFavorite}
              onAddToRoutine={(ex) => setAddTarget({ exercise: ex, mode: 'exercise' })}
            />
          )}
        </div>

        {/* Subtle Desktop Footer */}
        <footer className="hidden lg:block max-w-7xl mx-auto px-8 pt-6 border-t border-stone-200/70 dark:border-white/[0.06] text-xs text-stone-400 flex items-center justify-between">
          <span>LL FIT · Guía de entrenamiento, movilidad articular y registro de cargas.</span>
          <span>Dataset open-source · Ilustraciones © Gym visual</span>
        </footer>
      </main>

      {/* Mobile & Tablet Floating Bottom Dock Navigation */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 px-3 pb-safe pointer-events-none">
        <nav
          aria-label="Navegación móvil"
          className="pointer-events-auto max-w-md mx-auto mb-2 p-1.5 rounded-2xl bg-white/95 dark:bg-[#191513]/95 backdrop-blur-xl border border-stone-200/90 dark:border-white/10 shadow-2xl shadow-black/30"
        >
          <div className="grid grid-cols-5 gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              const isMobility = item.id === 'mobility';
              const hasLiveSession = item.id === 'workout' && activeWorkout !== null;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`relative flex flex-col items-center justify-center py-2 rounded-xl transition-all cursor-pointer ${
                    active
                      ? isMobility
                        ? 'bg-teal-500 text-stone-950 shadow-sm'
                        : 'bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-sm'
                      : 'text-stone-500 dark:text-stone-400'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'stroke-[2.5]' : ''}`} />
                  <span className="text-[10px] font-bold mt-0.5 truncate max-w-full px-0.5">
                    {item.label}
                  </span>
                  {hasLiveSession && !active && (
                    <span className="absolute top-1.5 right-3 w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Modals */}
      <ExerciseDetailModal
        exercise={detailExercise}
        isFavorite={detailExercise ? favoritesSet.has(detailExercise.id) : false}
        onClose={() => setDetailExercise(null)}
        onToggleFavorite={toggleFavorite}
        onAddToRoutine={(ex) => setAddTarget({ exercise: ex, mode: 'exercise' })}
      />

      <AddToRoutineModal
        exercise={addTarget?.exercise || null}
        defaultMode={addTarget?.mode || 'exercise'}
        routines={routines}
        onClose={() => setAddTarget(null)}
        onAddExercise={handleAddExerciseToRoutine}
        onAddMobility={handleAddMobilityToRoutine}
        onCreateRoutineAndAdd={handleCreateRoutineAndAdd}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-24 lg:bottom-6 right-4 lg:right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-2xl bg-stone-900 dark:bg-orange-500 text-white text-xs sm:text-sm font-bold shadow-2xl">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
