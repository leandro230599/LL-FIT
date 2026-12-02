import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  Search,
  X,
  SlidersHorizontal,
  Sparkles,
  PlayCircle,
  PauseCircle,
  RotateCcw,
  ArrowLeft,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import type { Exercise, MuscleGroupId, Routine } from '../types';
import { EQUIPMENT_FILTERS, MUSCLE_GROUPS, MUSCLE_GROUP_MAP } from '../data/constants';
import { ExerciseCard } from './ExerciseCard';

interface ExploreViewProps {
  exercises: Exercise[];
  loading: boolean;
  favorites: Set<string>;
  animateGifs: boolean;
  onToggleAnimateGifs: () => void;
  pickerRoutine: Routine | null;
  onExitPicker: () => void;
  onQuickAddToPicker: (ex: Exercise) => void;
  onSelectExercise: (ex: Exercise) => void;
  onToggleFavorite: (id: string) => void;
  onAddToRoutine: (ex: Exercise) => void;
}

const PAGE_SIZE = 24;

export const ExploreView: React.FC<ExploreViewProps> = ({
  exercises,
  loading,
  favorites,
  animateGifs,
  onToggleAnimateGifs,
  pickerRoutine,
  onExitPicker,
  onQuickAddToPicker,
  onSelectExercise,
  onToggleFavorite,
  onAddToRoutine,
}) => {
  const [selectedGroup, setSelectedGroup] = useState<MuscleGroupId>('all');
  const [selectedEquipment, setSelectedEquipment] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [showAllOutsideRoutine, setShowAllOutsideRoutine] = useState(false);

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const routineTargetGroups = pickerRoutine?.targetGroups || [];
  const restrictToRoutineGroups =
    Boolean(pickerRoutine) && routineTargetGroups.length > 0 && !showAllOutsideRoutine;

  const pickerExistingIds = useMemo(
    () => new Set(pickerRoutine?.exercises.map((e) => e.exerciseId) || []),
    [pickerRoutine]
  );

  // Reset sub-filters when entering/leaving picker mode
  useEffect(() => {
    setSelectedGroup('all');
    setShowAllOutsideRoutine(false);
    setVisibleCount(PAGE_SIZE);
  }, [pickerRoutine?.id]);

  // Reset pagination when filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [selectedGroup, selectedEquipment, search, restrictToRoutineGroups]);

  // Available muscle groups to show as filter chips
  const availableGroups = useMemo(() => {
    if (!restrictToRoutineGroups) return MUSCLE_GROUPS;
    const allowed = new Set<string>(routineTargetGroups);
    return MUSCLE_GROUPS.filter((g) => g.id === 'all' || allowed.has(g.id));
  }, [restrictToRoutineGroups, routineTargetGroups]);

  const baseExercises = useMemo(() => {
    if (!restrictToRoutineGroups) return exercises;
    const allowed = new Set<string>(routineTargetGroups);
    return exercises.filter((e) => allowed.has(e.group));
  }, [exercises, restrictToRoutineGroups, routineTargetGroups]);

  const groupCounts = useMemo(() => {
    const counts: Record<string, number> = { all: baseExercises.length };
    for (const ex of baseExercises) {
      counts[ex.group] = (counts[ex.group] || 0) + 1;
    }
    return counts;
  }, [baseExercises]);

  const filtered = useMemo(() => {
    const q = search
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    return baseExercises.filter((ex) => {
      if (selectedGroup !== 'all' && ex.group !== selectedGroup) return false;
      if (selectedEquipment !== 'all') {
        if (selectedEquipment === 'band') {
          if (!ex.equipment.includes('band')) return false;
        } else if (ex.equipment !== selectedEquipment) {
          return false;
        }
      }
      if (q) {
        const haystack = `${ex.nameEs} ${ex.nameEn} ${ex.targetEs} ${ex.equipmentEs} ${ex.bodyPartEs}`
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [baseExercises, selectedGroup, selectedEquipment, search]);

  const visibleExercises = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  );

  // Automatic Infinite Scroll via IntersectionObserver
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;
    if (visibleCount >= filtered.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => Math.min(filtered.length, prev + PAGE_SIZE));
        }
      },
      { rootMargin: '450px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visibleCount, filtered.length]);

  const hasActiveFilters =
    selectedGroup !== 'all' || selectedEquipment !== 'all' || search.trim() !== '';

  const resetFilters = () => {
    setSelectedGroup('all');
    setSelectedEquipment('all');
    setSearch('');
  };

  return (
    <div className="space-y-5">
      {/* Sticky Routine Picker Context Banner */}
      {pickerRoutine && (
        <div className="sticky top-[68px] z-30 p-3.5 sm:p-4 rounded-2xl theme-card border-2 theme-accent-border shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 theme-accent-text shrink-0" />
              <span className="text-xs font-bold uppercase tracking-wider theme-accent-text">
                Agregando directo a tu rutina
              </span>
            </div>
            <p className="font-display font-bold text-base sm:text-lg theme-text truncate">
              {pickerRoutine.name}{' '}
              <span className="text-xs font-semibold theme-muted">
                ({pickerRoutine.exercises.length} ejercicios)
              </span>
            </p>
            {routineTargetGroups.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] theme-muted">Mostrando solo:</span>
                {routineTargetGroups.map((g) => (
                  <span
                    key={g}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${MUSCLE_GROUP_MAP[g].badgeClass}`}
                  >
                    {MUSCLE_GROUP_MAP[g].shortLabel}
                  </span>
                ))}
                <button
                  type="button"
                  onClick={() => setShowAllOutsideRoutine((v) => !v)}
                  className="text-[11px] font-bold theme-accent-text hover:underline ml-1 cursor-pointer"
                >
                  {showAllOutsideRoutine ? 'Filtrar solo mis músculos' : 'Ver otros músculos'}
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onExitPicker}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl theme-accent-btn font-bold text-xs sm:text-sm shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Volver a mi rutina
          </button>
        </div>
      )}

      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl theme-hero border border-white/10 p-5 sm:p-7 text-white shadow-xl">
        <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-white/95 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{baseExercises.length.toLocaleString('es-AR')} ejercicios con GIF demostrativo</span>
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight leading-tight">
              {pickerRoutine ? 'Elegí ejercicios para tu rutina' : 'Biblioteca de Ejercicios'}
            </h1>
            <p className="text-sm text-white/80 leading-relaxed">
              {pickerRoutine
                ? 'Tocá "+ Agregar" y se suman al instante (intercalando automáticamente si tenés varios músculos).'
                : 'Deslizá hacia abajo para cargar más ejercicios automáticamente, filtrá por músculo o equipamiento y revisá la técnica.'}
            </p>
          </div>

          {/* Search Bar */}
          <div className="w-full lg:w-96 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-white/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar press, sentadilla, curl, remo..."
                className="w-full pl-10 pr-10 py-3 rounded-2xl bg-white/12 hover:bg-white/16 focus:bg-white/18 border border-white/20 focus:border-white text-sm text-white placeholder:text-white/60 focus:outline-none transition-all"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Muscle Group Selector & Controls */}
      <section aria-label="Grupos musculares" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider theme-muted">
            Grupos musculares
          </h2>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleAnimateGifs}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap transition-all cursor-pointer ${
                animateGifs
                  ? 'theme-accent-solid border-transparent shadow-xs'
                  : 'theme-card theme-muted hover:opacity-90'
              }`}
            >
              {animateGifs ? (
                <>
                  <PauseCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>GIFs: Activados</span>
                </>
              ) : (
                <>
                  <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>GIFs: Pausados</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap transition-all cursor-pointer ${
                showFilters || selectedEquipment !== 'all'
                  ? 'theme-accent-soft theme-accent-text'
                  : 'theme-card theme-text'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span>Equipo</span>
              {selectedEquipment !== 'all' && (
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
              )}
            </button>
          </div>
        </div>

        {/* Muscle Chips */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
          {availableGroups.map((group) => {
            const active = selectedGroup === group.id;
            const count = groupCounts[group.id] || 0;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => setSelectedGroup(group.id)}
                className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                  active
                    ? 'theme-accent-solid border-transparent shadow-md'
                    : 'theme-card theme-text hover:opacity-90'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: active ? 'var(--accent-fg)' : group.accent }}
                />
                <span>{group.shortLabel}</span>
                <span
                  className={`text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded-md ${
                    active ? 'bg-black/20' : 'theme-soft theme-muted'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Equipment Filter Strip */}
        {showFilters && (
          <div className="p-3.5 rounded-2xl theme-card border space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold theme-muted">
                Filtrar por equipamiento disponible
              </span>
              {selectedEquipment !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedEquipment('all')}
                  className="text-xs font-bold theme-accent-text hover:underline cursor-pointer"
                >
                  Limpiar equipo
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {EQUIPMENT_FILTERS.map((eq) => {
                const active = selectedEquipment === eq.id;
                return (
                  <button
                    key={eq.id}
                    type="button"
                    onClick={() => setSelectedEquipment(eq.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      active ? 'theme-accent-solid' : 'theme-soft theme-text hover:opacity-85'
                    }`}
                  >
                    {eq.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Results Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm theme-muted">
        <p>
          Mostrando{' '}
          <strong className="theme-text tabular-nums">{visibleExercises.length}</strong> de{' '}
          <strong className="theme-text tabular-nums">
            {filtered.length.toLocaleString('es-AR')}
          </strong>{' '}
          ejercicios
        </p>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-bold theme-accent-text hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restablecer filtros
          </button>
        )}
      </div>

      {/* Exercise Grid + Infinite Scroll Sentinel */}
      {loading ? (
        <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl theme-card border p-3.5 space-y-3 animate-pulse"
            >
              <div className="aspect-square rounded-xl theme-soft" />
              <div className="h-4 w-24 rounded theme-soft" />
              <div className="h-5 w-3/4 rounded theme-soft" />
              <div className="h-9 rounded-xl theme-soft" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl theme-card border p-10 text-center space-y-3">
          <p className="font-display font-bold text-lg theme-text">
            No encontramos ejercicios con esos filtros
          </p>
          <p className="text-sm theme-muted max-w-md mx-auto">
            Probá buscando otro término o quitá el filtro de equipamiento.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl theme-accent-btn font-bold text-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Ver todos los ejercicios
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {visibleExercises.map((ex) => (
              <ExerciseCard
                key={ex.id}
                exercise={ex}
                isFavorite={favorites.has(ex.id)}
                alwaysAnimateGifs={animateGifs}
                pickerMode={Boolean(pickerRoutine)}
                isAddedInPicker={pickerExistingIds.has(ex.id)}
                onSelect={onSelectExercise}
                onToggleFavorite={onToggleFavorite}
                onAddToRoutine={(item) => {
                  if (pickerRoutine) {
                    onQuickAddToPicker(item);
                  } else {
                    onAddToRoutine(item);
                  }
                }}
              />
            ))}
          </div>

          {/* Infinite Scroll Sentinel */}
          <div ref={sentinelRef} className="py-6 flex items-center justify-center">
            {visibleCount < filtered.length ? (
              <div className="inline-flex items-center gap-2 text-xs font-semibold theme-muted">
                <Loader2 className="w-4 h-4 animate-spin theme-accent-text" />
                <span>Cargando más ejercicios...</span>
              </div>
            ) : (
              <p className="text-xs font-medium theme-muted">
                Llegaste al final · {filtered.length.toLocaleString('es-AR')} ejercicios mostrados
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
};
