import React, { useMemo, useState, useEffect } from 'react';
import {
  Search,
  X,
  SlidersHorizontal,
  Sparkles,
  PlayCircle,
  RotateCcw,
  ArrowDown,
} from 'lucide-react';
import type { Exercise, MuscleGroupId } from '../types';
import { EQUIPMENT_FILTERS, MUSCLE_GROUPS } from '../data/constants';
import { ExerciseCard } from './ExerciseCard';

interface ExploreViewProps {
  exercises: Exercise[];
  loading: boolean;
  favorites: Set<string>;
  onSelectExercise: (ex: Exercise) => void;
  onToggleFavorite: (id: string) => void;
  onAddToRoutine: (ex: Exercise) => void;
}

const PAGE_SIZE = 24;

export const ExploreView: React.FC<ExploreViewProps> = ({
  exercises,
  loading,
  favorites,
  onSelectExercise,
  onToggleFavorite,
  onAddToRoutine,
}) => {
  const [selectedGroup, setSelectedGroup] = useState<MuscleGroupId>('all');
  const [selectedEquipment, setSelectedEquipment] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [alwaysAnimateGifs, setAlwaysAnimateGifs] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Reset pagination when filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [selectedGroup, selectedEquipment, search]);

  const groupCounts = useMemo(() => {
    const counts: Record<string, number> = { all: exercises.length };
    for (const ex of exercises) {
      counts[ex.group] = (counts[ex.group] || 0) + 1;
    }
    return counts;
  }, [exercises]);

  const filtered = useMemo(() => {
    const q = search
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    return exercises.filter((ex) => {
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
  }, [exercises, selectedGroup, selectedEquipment, search]);

  const visibleExercises = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  );

  const hasActiveFilters =
    selectedGroup !== 'all' || selectedEquipment !== 'all' || search.trim() !== '';

  const resetFilters = () => {
    setSelectedGroup('all');
    setSelectedEquipment('all');
    setSearch('');
  };

  return (
    <div className="space-y-5">
      {/* Compact Athletic Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1D1410] via-[#16110F] to-[#21130A] dark:from-[#121723] dark:via-[#16110F] dark:to-[#20120A] border border-stone-800/80 dark:border-white/[0.08] p-5 sm:p-7 text-white shadow-xl">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-orange-500/15 blur-3xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-14 w-48 h-48 rounded-full bg-sky-500/10 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-500/15 border border-orange-500/30 text-orange-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{exercises.length.toLocaleString('es-AR')} ejercicios con GIF demostrativo</span>
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight leading-tight">
              Biblioteca de Ejercicios de Gimnasio
            </h1>
            <p className="text-sm text-stone-300/90 leading-relaxed">
              Explorá por grupo muscular o equipamiento, mirá la técnica animada paso a paso y armá tus rutinas semanales.
            </p>
          </div>

          {/* Search Bar */}
          <div className="w-full lg:w-96 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar press banca, sentadilla, curl, espalda..."
                className="w-full pl-10 pr-10 py-3 rounded-2xl bg-white/10 hover:bg-white/[0.13] focus:bg-white/[0.15] border border-white/15 focus:border-orange-500 text-sm text-white placeholder:text-stone-400 focus:outline-none transition-all"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Muscle Group Horizontal Selector */}
      <section aria-label="Grupos musculares" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Grupos musculares
          </h2>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAlwaysAnimateGifs((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap transition-all cursor-pointer ${
                alwaysAnimateGifs
                  ? 'bg-orange-500 text-white border-orange-500 shadow-xs'
                  : 'bg-white dark:bg-[#161312] text-stone-600 dark:text-stone-300 border-stone-200 dark:border-white/10 hover:border-stone-300'
              }`}
            >
              <PlayCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{alwaysAnimateGifs ? 'GIFs activos' : 'Animar GIFs'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap transition-all cursor-pointer ${
                showFilters || selectedEquipment !== 'all'
                  ? 'bg-stone-900 dark:bg-white text-white dark:text-stone-950 border-transparent'
                  : 'bg-white dark:bg-[#161312] text-stone-600 dark:text-stone-300 border-stone-200 dark:border-white/10 hover:border-stone-300'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span>Equipo</span>
              {selectedEquipment !== 'all' && (
                <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
              )}
            </button>
          </div>
        </div>

        {/* Swipeable Muscle Chips */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
          {MUSCLE_GROUPS.map((group) => {
            const active = selectedGroup === group.id;
            const count = groupCounts[group.id] || 0;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => setSelectedGroup(group.id)}
                className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                  active
                    ? 'bg-orange-500 text-white border-orange-500 shadow-md shadow-orange-500/20'
                    : 'bg-white dark:bg-[#161312] text-stone-700 dark:text-stone-200 border-stone-200/90 dark:border-white/[0.08] hover:border-stone-300 dark:hover:border-white/20'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: active ? '#090B10' : group.accent }}
                />
                <span>{group.shortLabel}</span>
                <span
                  className={`text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded-md ${
                    active
                      ? 'bg-black/20 text-white'
                      : 'bg-stone-100 dark:bg-white/[0.07] text-stone-500 dark:text-stone-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Collapsible Equipment Filter Strip */}
        {showFilters && (
          <div className="p-3.5 rounded-2xl bg-white dark:bg-[#161312] border border-stone-200/80 dark:border-white/[0.08] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                Filtrar por equipamiento disponible
              </span>
              {selectedEquipment !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedEquipment('all')}
                  className="text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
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
                      active
                        ? 'bg-stone-900 dark:bg-orange-500 text-white'
                        : 'bg-stone-100 dark:bg-white/[0.06] text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-white/10'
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
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-stone-500 dark:text-stone-400">
        <p>
          Mostrando{' '}
          <strong className="text-stone-900 dark:text-white tabular-nums">
            {visibleExercises.length}
          </strong>{' '}
          de{' '}
          <strong className="text-stone-900 dark:text-white tabular-nums">
            {filtered.length.toLocaleString('es-AR')}
          </strong>{' '}
          ejercicios
          {!alwaysAnimateGifs && (
            <span className="hidden md:inline text-stone-400">
              {' '}· Pasá el cursor o tocá un ejercicio para ver su GIF animado
            </span>
          )}
        </p>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restablecer filtros
          </button>
        )}
      </div>

      {/* Exercise Grid */}
      {loading ? (
        <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl bg-white dark:bg-[#161312] border border-stone-200/80 dark:border-white/[0.07] p-3.5 space-y-3 animate-pulse"
            >
              <div className="aspect-square rounded-xl bg-stone-200 dark:bg-white/5" />
              <div className="h-4 w-24 rounded bg-stone-200 dark:bg-white/5" />
              <div className="h-5 w-3/4 rounded bg-stone-200 dark:bg-white/5" />
              <div className="h-9 rounded-xl bg-stone-200 dark:bg-white/5" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#161312] border border-stone-200/80 dark:border-white/[0.08] p-10 text-center space-y-3">
          <p className="font-display font-bold text-lg text-stone-900 dark:text-white">
            No encontramos ejercicios con esos filtros
          </p>
          <p className="text-sm text-stone-500 dark:text-stone-400 max-w-md mx-auto">
            Probá buscando otro término (en español o inglés, como &quot;sentadilla&quot;, &quot;press&quot; o &quot;squat&quot;) o quitá el filtro de equipamiento.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white font-bold text-sm cursor-pointer"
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
                alwaysAnimateGifs={alwaysAnimateGifs}
                onSelect={onSelectExercise}
                onToggleFavorite={onToggleFavorite}
                onAddToRoutine={onAddToRoutine}
              />
            ))}
          </div>

          {visibleCount < filtered.length && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-white dark:bg-[#161312] hover:bg-stone-100 dark:hover:bg-white/[0.08] border border-stone-200 dark:border-white/10 text-sm font-bold text-stone-900 dark:text-white shadow-xs transition-all cursor-pointer"
              >
                <ArrowDown className="w-4 h-4 text-orange-500 dark:text-orange-400" />
                Cargar más ejercicios ({filtered.length - visibleCount} restantes)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
