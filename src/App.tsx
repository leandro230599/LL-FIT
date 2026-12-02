import React, { useState, useEffect, useMemo } from 'react';
import {
  Dumbbell,
  Activity,
  CalendarRange,
  Flame,
  ClipboardList,
  Palette,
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
  SpecificMuscleGroupId,
  SplitRecommendation,
  ThemeId,
  WeightEntry,
  WorkoutLog,
} from './types';
import { ROUTINE_COLORS } from './data/constants';
import { getMobilityForMuscleGroups } from './data/mobilityData';
import { THEME_MAP } from './data/themes';
import { interleaveRoutineExercises } from './utils/routineUtils';
import {
  calculateEstimated1RM,
  loadActiveWorkout,
  loadAnimateGifs,
  loadBodyWeightEntries,
  loadFavorites,
  loadHistory,
  loadRoutines,
  loadTheme,
  loadWeightEntries,
  saveActiveWorkout,
  saveAnimateGifs,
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
import { ThemePickerModal } from './components/ThemePickerModal';

// Default landing tab is "routines", and "explore" is labeled "Ejercicios"
const NAV_ITEMS: {
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'routines', label: 'Rutinas', icon: CalendarRange },
  { id: 'explore', label: 'Ejercicios', icon: Dumbbell },
  { id: 'mobility', label: 'Movilidad', icon: Activity },
  { id: 'workout', label: 'Entrenar', icon: Flame },
  { id: 'tracker', label: 'Registro', icon: ClipboardList },
];

export default function App() {
  // Start on Routines by default!
  const [tab, setTab] = useState<AppTab>('routines');
  const [theme, setTheme] = useState<ThemeId>(() => loadTheme());
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [animateGifs, setAnimateGifs] = useState<boolean>(() => loadAnimateGifs());

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);

  const [routines, setRoutines] = useState<Routine[]>(() => loadRoutines());
  const [selectedRoutineId, setSelectedRoutineId] = useState<string | null>(
    () => loadRoutines()[0]?.id || null
  );
  // Active picker context when navigating from a specific routine to "Ejercicios"
  const [pickerRoutineId, setPickerRoutineId] = useState<string | null>(null);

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

  // Apply multi-theme attribute & dark/light class
  useEffect(() => {
    const root = document.documentElement;
    const meta = THEME_MAP[theme] || THEME_MAP['carbon-flame'];
    root.setAttribute('data-theme', meta.id);
    if (meta.mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(meta.id);
  }, [theme]);

  useEffect(() => saveAnimateGifs(animateGifs), [animateGifs]);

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

  const pickerRoutine = useMemo(
    () => (pickerRoutineId ? routines.find((r) => r.id === pickerRoutineId) || null : null),
    [pickerRoutineId, routines]
  );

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

  const appendExerciseWithAutoInterleave = (
    routine: Routine,
    newItem: RoutineExercise
  ): Routine => {
    const combined = [...routine.exercises, newItem];
    const shouldInterleave = routine.autoInterleave !== false;
    return {
      ...routine,
      exercises: shouldInterleave
        ? interleaveRoutineExercises(combined, exerciseMap)
        : combined,
    };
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
      prev.map((r) => (r.id === routineId ? appendExerciseWithAutoInterleave(r, newItem) : r))
    );
    const target = routines.find((r) => r.id === routineId);
    showToast(`Agregado a "${target?.name || 'tu rutina'}"`);
  };

  // Direct 1-click add when coming from a specific routine
  const handleQuickAddToPicker = (ex: Exercise) => {
    if (!pickerRoutine) return;
    const alreadyIn = pickerRoutine.exercises.some((item) => item.exerciseId === ex.id);
    if (alreadyIn) {
      showToast(`"${ex.nameEs}" ya está en ${pickerRoutine.name}`);
      return;
    }
    const defaultUnit =
      ex.equipment.includes('machine') || ex.equipment === 'cable' ? 'ladrillos' : 'kg';
    const newItem: RoutineExercise = {
      uid: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      exerciseId: ex.id,
      sets: 3,
      reps: '12',
      weightKg: defaultUnit === 'ladrillos' ? 5 : 10,
      weightUnit: defaultUnit,
      restSec: 0, // Opcional por defecto
    };
    setRoutines((prev) =>
      prev.map((r) =>
        r.id === pickerRoutine.id ? appendExerciseWithAutoInterleave(r, newItem) : r
      )
    );
    showToast(`+ ${ex.nameEs} agregado a "${pickerRoutine.name}"`);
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
    const newId = `rut-${Date.now()}`;
    const newRoutine: Routine = {
      id: newId,
      name: routineName,
      description: '',
      days: [],
      color: ROUTINE_COLORS[routines.length % ROUTINE_COLORS.length],
      autoInterleave: true,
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
    setSelectedRoutineId(newId);
    showToast(`Rutina "${routineName}" creada`);
  };

  const handleCreateRoutine = (payload: {
    name: string;
    description: string;
    days: DayOfWeek[];
    color: string;
    isTemporary: boolean;
    targetGroups: SpecificMuscleGroupId[];
    openPickerAfter?: boolean;
  }) => {
    const newId = `rut-${Date.now()}`;
    // Automatically generate 1 mobility movement per chosen muscle group!
    const autoMobility = getMobilityForMuscleGroups(payload.targetGroups).map((m, idx) => ({
      uid: `mob-init-${Date.now()}-${idx}`,
      exerciseId: m.exerciseId,
      prescription: m.prescription,
    }));

    const created: Routine = {
      id: newId,
      name: payload.name,
      description: payload.description,
      days: payload.days,
      color: payload.color,
      isTemporary: payload.isTemporary,
      targetGroups: payload.targetGroups,
      autoInterleave: true,
      mobility: autoMobility,
      exercises: [],
      createdAt: new Date().toISOString(),
    };

    setRoutines((prev) => [created, ...prev]);
    setSelectedRoutineId(newId);

    if (payload.openPickerAfter) {
      setPickerRoutineId(newId);
      setTab('explore');
      showToast(
        autoMobility.length > 0
          ? `Rutina creada con ${autoMobility.length} movimientos articulares. ¡Elegí tus ejercicios!`
          : `Rutina "${payload.name}" creada. ¡Elegí tus ejercicios!`
      );
    } else {
      showToast(
        autoMobility.length > 0
          ? `Rutina creada con ${autoMobility.length} movimientos articulares`
          : `Rutina "${payload.name}" creada`
      );
    }
  };

  const handleUpdateRoutine = (updated: Routine) => {
    setRoutines((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  };

  const handleDeleteRoutine = (id: string) => {
    setRoutines((prev) => prev.filter((r) => r.id !== id));
    if (selectedRoutineId === id) setSelectedRoutineId(null);
    if (pickerRoutineId === id) setPickerRoutineId(null);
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
    setSelectedRoutineId(copy.id);
    showToast('Rutina duplicada');
  };

  const handleApplySplit = (split: SplitRecommendation) => {
    const now = new Date().toISOString();
    const stamped: Routine[] = split.routines.map((r, rIdx) => ({
      ...r,
      id: `split-${Date.now()}-${rIdx}`,
      autoInterleave: true,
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
    if (stamped[0]) setSelectedRoutineId(stamped[0].id);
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
      isTemporary: routine.isTemporary,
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
          weightUnit: item.weightUnit || 'kg',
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
        const unit = exLog.weightUnit || 'kg';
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
          weightUnit: unit,
          reps: bestSet.reps,
          sets: doneSets.length,
          notes: `Registrado desde: ${activeWorkout.routineName}`,
          estimated1RM:
            unit === 'kg' ? calculateEstimated1RM(bestSet.weightKg, bestSet.reps) : bestSet.weightKg,
        });
      });

      if (autoEntries.length > 0) {
        setWeightEntries((prev) => [...autoEntries, ...prev]);
      }
    }

    setHistory((prev) => [log, ...prev]);
    setActiveWorkout(null);
    showToast('¡Entrenamiento completado y guardado!');
  };

  const handleCancelWorkout = () => {
    setActiveWorkout(null);
    showToast('Sesión cancelada');
  };

  const handleAddWeightEntry = (entry: Omit<WeightEntry, 'id' | 'estimated1RM'>) => {
    const unit = entry.weightUnit || 'kg';
    const newEntry: WeightEntry = {
      ...entry,
      weightUnit: unit,
      id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      estimated1RM:
        unit === 'kg' ? calculateEstimated1RM(entry.weightKg, entry.reps) : entry.weightKg,
    };
    setWeightEntries((prev) => [newEntry, ...prev]);
    showToast(
      `Marca guardada: ${entry.weightKg} ${unit === 'ladrillos' ? 'ladr.' : 'kg'} × ${entry.reps}`
    );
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

  const handleNavClick = (nextTab: AppTab) => {
    // Clicking "Ejercicios" manually from nav clears routine picker mode so browsing is unrestricted
    if (nextTab === 'explore') {
      setPickerRoutineId(null);
    }
    setTab(nextTab);
  };

  const currentThemeMeta = THEME_MAP[theme] || THEME_MAP['carbon-flame'];

  return (
    <div className="min-h-screen flex flex-col theme-app">
      {/* Unified Top Glass Header */}
      <header className="sticky top-0 z-40 theme-header backdrop-blur-xl border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => handleNavClick('routines')}
            className="flex items-center gap-2.5 text-left group cursor-pointer shrink-0"
          >
            <div className="w-9 h-9 rounded-xl theme-accent-btn flex items-center justify-center shadow-lg font-display font-extrabold text-sm tracking-tight group-hover:scale-105 transition-transform">
              LL
            </div>
            <div>
              <span className="font-display font-extrabold text-lg sm:text-xl tracking-tight theme-text block leading-none">
                LL <span className="theme-accent-text">FIT</span>
              </span>
              <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-widest theme-muted">
                Training Studio
              </span>
            </div>
          </button>

          {/* Desktop Center Floating Pill Navigation */}
          <nav
            aria-label="Navegación principal"
            className="hidden lg:flex items-center gap-1 p-1 rounded-2xl theme-soft border"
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
                  onClick={() => handleNavClick(item.id)}
                  className={`relative inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                    active
                      ? isMobility
                        ? 'bg-teal-500 text-stone-950 shadow-md'
                        : 'theme-accent-btn shadow-md'
                      : 'theme-muted hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  {hasLiveSession && (
                    <span
                      className={`w-2 h-2 rounded-full ${
                        active ? 'bg-white' : 'bg-[var(--accent)] animate-pulse'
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full theme-accent-btn text-xs font-bold shadow-md cursor-pointer"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>En curso</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowThemePicker(true)}
              aria-label="Cambiar tema de color"
              className="inline-flex items-center gap-2 h-9 px-3 rounded-xl theme-card border text-xs font-bold theme-text hover:opacity-90 transition-opacity cursor-pointer"
            >
              <span
                className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0"
                style={{ backgroundColor: currentThemeMeta.accentSwatch }}
              />
              <Palette className="w-3.5 h-3.5 theme-muted sm:hidden" />
              <span className="hidden sm:inline">{currentThemeMeta.name}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 pb-28 lg:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
          {tab === 'routines' && (
            <RoutinesView
              routines={routines}
              selectedRoutineId={selectedRoutineId}
              onSelectRoutineId={setSelectedRoutineId}
              exerciseMap={exerciseMap}
              onCreateRoutine={handleCreateRoutine}
              onUpdateRoutine={handleUpdateRoutine}
              onDeleteRoutine={handleDeleteRoutine}
              onDuplicateRoutine={handleDuplicateRoutine}
              onApplySplit={handleApplySplit}
              onImportRoutines={handleImportRoutines}
              onStartWorkout={handleStartWorkout}
              onSelectExercise={setDetailExercise}
              onPickExercisesForRoutine={(routineId) => {
                setPickerRoutineId(routineId);
                setTab('explore');
              }}
            />
          )}

          {tab === 'explore' && (
            <ExploreView
              exercises={exercises}
              loading={loading}
              favorites={favoritesSet}
              animateGifs={animateGifs}
              onToggleAnimateGifs={() => setAnimateGifs((v) => !v)}
              pickerRoutine={pickerRoutine}
              onExitPicker={() => {
                if (pickerRoutine) setSelectedRoutineId(pickerRoutine.id);
                setPickerRoutineId(null);
                setTab('routines');
              }}
              onQuickAddToPicker={handleQuickAddToPicker}
              onSelectExercise={setDetailExercise}
              onToggleFavorite={toggleFavorite}
              onAddToRoutine={(ex) => setAddTarget({ exercise: ex, mode: 'exercise' })}
            />
          )}

          {tab === 'mobility' && (
            <MobilityView
              exerciseMap={exerciseMap}
              animateGifs={animateGifs}
              onToggleAnimateGifs={() => setAnimateGifs((v) => !v)}
              onSelectExercise={setDetailExercise}
              onAddToRoutine={(ex) => setAddTarget({ exercise: ex, mode: 'mobility' })}
            />
          )}

          {tab === 'workout' && (
            <WorkoutModeView
              activeWorkout={activeWorkout}
              routines={routines}
              exerciseMap={exerciseMap}
              animateGifs={animateGifs}
              onStartRoutine={handleStartWorkout}
              onUpdateActiveWorkout={setActiveWorkout}
              onFinishWorkout={handleFinishWorkout}
              onCancelWorkout={handleCancelWorkout}
              onSelectExercise={setDetailExercise}
              onGoTracker={() => setTab('tracker')}
              onGoRoutines={() => setTab('routines')}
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

        {/* Desktop Footer */}
        <footer className="hidden lg:flex max-w-7xl mx-auto px-8 pt-6 border-t theme-border text-xs theme-muted items-center justify-between">
          <span>LL FIT · Rutinas, Ejercicios con GIF, Movilidad Articular y Registro.</span>
          <span>Dataset open-source · Ilustraciones © Gym visual</span>
        </footer>
      </main>

      {/* Mobile & Tablet Floating Bottom Dock Navigation */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 px-3 pb-safe pointer-events-none">
        <nav
          aria-label="Navegación móvil"
          className="pointer-events-auto max-w-md mx-auto mb-2 p-1.5 rounded-2xl theme-card border shadow-2xl shadow-black/30 backdrop-blur-xl"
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
                  onClick={() => handleNavClick(item.id)}
                  className={`relative flex flex-col items-center justify-center py-2 rounded-xl transition-all cursor-pointer ${
                    active
                      ? isMobility
                        ? 'bg-teal-500 text-stone-950 shadow-sm'
                        : 'theme-accent-btn shadow-sm'
                      : 'theme-muted'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'stroke-[2.5]' : ''}`} />
                  <span className="text-[10px] font-bold mt-0.5 truncate max-w-full px-0.5">
                    {item.label}
                  </span>
                  {hasLiveSession && !active && (
                    <span className="absolute top-1.5 right-3 w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Modals */}
      <ThemePickerModal
        isOpen={showThemePicker}
        currentTheme={theme}
        onSelectTheme={(id) => {
          setTheme(id);
          showToast(`Tema cambiado a ${THEME_MAP[id].name}`);
        }}
        onClose={() => setShowThemePicker(false)}
      />

      <ExerciseDetailModal
        exercise={detailExercise}
        isFavorite={detailExercise ? favoritesSet.has(detailExercise.id) : false}
        onClose={() => setDetailExercise(null)}
        onToggleFavorite={toggleFavorite}
        onAddToRoutine={(ex) => {
          if (pickerRoutine) {
            handleQuickAddToPicker(ex);
          } else {
            setAddTarget({ exercise: ex, mode: 'exercise' });
          }
        }}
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
        <div className="fixed bottom-24 lg:bottom-6 right-4 lg:right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-2xl theme-accent-btn text-xs sm:text-sm font-bold shadow-2xl">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
