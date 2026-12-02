import React, { useMemo, useState } from 'react';
import {
  Activity,
  PlayCircle,
  PauseCircle,
  Clock,
  ChevronRight,
  Plus,
  ShieldCheck,
  Dumbbell,
} from 'lucide-react';
import type { Exercise, JointId, MuscleGroupId } from '../types';
import {
  JOINT_CATEGORIES,
  JOINT_META_MAP,
  JOINT_MOBILITY_ITEMS,
} from '../data/mobilityData';
import { MUSCLE_GROUPS } from '../data/constants';
import { ExerciseMedia } from './ExerciseMedia';

interface MobilityViewProps {
  exerciseMap: Map<string, Exercise>;
  animateGifs: boolean;
  onToggleAnimateGifs: () => void;
  onSelectExercise: (ex: Exercise) => void;
  onAddToRoutine: (ex: Exercise) => void;
}

const PHASE_LABELS: Record<
  'calentamiento' | 'enfriamiento' | 'ambos',
  { label: string; cls: string }
> = {
  calentamiento: {
    label: 'Antes de entrenar',
    cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  },
  enfriamiento: {
    label: 'Post-entreno',
    cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  },
  ambos: {
    label: 'Pre y Post',
    cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
};

export const MobilityView: React.FC<MobilityViewProps> = ({
  exerciseMap,
  animateGifs,
  onToggleAnimateGifs,
  onSelectExercise,
  onAddToRoutine,
}) => {
  // Single clear filter mode so the user never gets confused between two competing filters
  const [filterMode, setFilterMode] = useState<'muscle' | 'joint'>('muscle');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroupId>('all');
  const [selectedJoint, setSelectedJoint] = useState<JointId>('all');
  const [phaseFilter, setPhaseFilter] = useState<'all' | 'calentamiento' | 'enfriamiento'>('all');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const jointCounts = useMemo(() => {
    const counts: Record<string, number> = { all: JOINT_MOBILITY_ITEMS.length };
    for (const item of JOINT_MOBILITY_ITEMS) {
      counts[item.joint] = (counts[item.joint] || 0) + 1;
    }
    return counts;
  }, []);

  const muscleCounts = useMemo(() => {
    const counts: Record<string, number> = { all: JOINT_MOBILITY_ITEMS.length };
    for (const item of JOINT_MOBILITY_ITEMS) {
      for (const g of item.idealBefore) {
        counts[g] = (counts[g] || 0) + 1;
      }
    }
    return counts;
  }, []);

  const filtered = useMemo(() => {
    return JOINT_MOBILITY_ITEMS.filter((item) => {
      if (filterMode === 'joint') {
        if (selectedJoint !== 'all' && item.joint !== selectedJoint) return false;
      } else {
        if (selectedMuscle !== 'all' && !item.idealBefore.includes(selectedMuscle)) return false;
      }
      if (phaseFilter === 'calentamiento' && item.phase === 'enfriamiento') return false;
      if (phaseFilter === 'enfriamiento' && item.phase === 'calentamiento') return false;
      return true;
    });
  }, [filterMode, selectedJoint, selectedMuscle, phaseFilter]);

  return (
    <div className="space-y-6">
      {/* Banner */}
      <section className="relative overflow-hidden rounded-3xl theme-hero border border-white/10 p-5 sm:p-7 text-white shadow-xl">
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-400/20 border border-teal-400/35 text-teal-200 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{JOINT_MOBILITY_ITEMS.length} movimientos articulares y estiramientos con GIF</span>
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight leading-tight">
              Movilidad Articular y Calentamiento
            </h1>
            <p className="text-sm text-white/80 leading-relaxed">
              Prepará tus articulaciones y tendones antes de entrenar bíceps, tríceps, pecho, espalda, hombros o piernas. Elegí cómo querés buscar abajo.
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleAnimateGifs}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold border whitespace-nowrap transition-all self-start lg:self-auto cursor-pointer ${
              animateGifs
                ? 'bg-teal-400 text-stone-950 border-teal-300'
                : 'bg-white/10 text-white border-white/20 hover:bg-white/15'
            }`}
          >
            {animateGifs ? (
              <>
                <PauseCircle className="w-4 h-4 shrink-0" />
                <span>GIFs: Activados</span>
              </>
            ) : (
              <>
                <PlayCircle className="w-4 h-4 shrink-0" />
                <span>GIFs: Pausados</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Clear, Guided 2-Mode Filter Card */}
      <section className="p-4 sm:p-5 rounded-3xl theme-card border space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Mode Switcher */}
          <div className="grid grid-cols-2 sm:inline-flex p-1 rounded-2xl theme-soft gap-1">
            <button
              type="button"
              onClick={() => setFilterMode('muscle')}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                filterMode === 'muscle'
                  ? 'bg-teal-500 text-stone-950 shadow-xs'
                  : 'theme-muted'
              }`}
            >
              <Dumbbell className="w-4 h-4 shrink-0" />
              <span>Por músculo a entrenar</span>
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('joint')}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                filterMode === 'joint'
                  ? 'bg-teal-500 text-stone-950 shadow-xs'
                  : 'theme-muted'
              }`}
            >
              <Activity className="w-4 h-4 shrink-0" />
              <span>Por articulación</span>
            </button>
          </div>

          {/* Phase filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'calentamiento', 'enfriamiento'] as const).map((ph) => (
              <button
                key={ph}
                type="button"
                onClick={() => setPhaseFilter(ph)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  phaseFilter === ph
                    ? 'theme-accent-solid'
                    : 'theme-soft theme-muted hover:opacity-85'
                }`}
              >
                {ph === 'all' ? 'Todos los momentos' : ph === 'calentamiento' ? 'Pre-entreno' : 'Post-entreno'}
              </button>
            ))}
          </div>
        </div>

        {/* Helpful 1-line explanation of active filter mode */}
        <p className="text-xs sm:text-sm theme-muted">
          {filterMode === 'muscle'
            ? 'Elegí el grupo muscular que vas a entrenar hoy (ej. Bíceps, Pecho, Piernas) para ver qué movimientos articulares te conviene hacer:'
            : 'Elegí directamente la articulación o zona del cuerpo que querés lubricar o descomprimir:'}
        </p>

        {/* Chips for active mode */}
        {filterMode === 'muscle' ? (
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap">
            {MUSCLE_GROUPS.map((g) => {
              const active = selectedMuscle === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedMuscle(g.id)}
                  className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                    active
                      ? 'bg-teal-500 text-stone-950 border-teal-400 shadow-sm'
                      : 'theme-soft theme-text hover:opacity-90'
                  }`}
                >
                  <span>{g.id === 'all' ? 'Todos los músculos' : g.shortLabel}</span>
                  <span
                    className={`text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded-md ${
                      active ? 'bg-black/15 text-stone-950' : 'theme-card theme-muted'
                    }`}
                  >
                    {muscleCounts[g.id] || 0}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap">
            {JOINT_CATEGORIES.map((joint) => {
              const active = selectedJoint === joint.id;
              return (
                <button
                  key={joint.id}
                  type="button"
                  onClick={() => setSelectedJoint(joint.id)}
                  className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                    active
                      ? 'bg-teal-500 text-stone-950 border-teal-400 shadow-sm'
                      : 'theme-soft theme-text hover:opacity-90'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: active ? '#0c0a09' : joint.accent }}
                  />
                  <span>{joint.shortLabel}</span>
                  <span
                    className={`text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded-md ${
                      active ? 'bg-black/15 text-stone-950' : 'theme-card theme-muted'
                    }`}
                  >
                    {jointCounts[joint.id] || 0}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Results Count */}
      <p className="text-xs sm:text-sm theme-muted">
        Mostrando <strong className="theme-text tabular-nums">{filtered.length}</strong> movimientos
        articulares
      </p>

      {/* Mobility Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((item) => {
          const ex = exerciseMap.get(item.exerciseId);
          if (!ex) return null;
          const jointMeta = JOINT_META_MAP[item.joint];
          const phaseInfo = PHASE_LABELS[item.phase];
          const isAnimated = animateGifs || hoveredId === item.exerciseId;

          return (
            <article
              key={item.exerciseId}
              onMouseEnter={() => setHoveredId(item.exerciseId)}
              onMouseLeave={() => setHoveredId(null)}
              className="flex flex-col rounded-2xl theme-card border overflow-hidden shadow-xs hover:border-teal-500/45 transition-all"
            >
              <div className="p-4 flex gap-3.5 items-start">
                <button
                  type="button"
                  onClick={() => onSelectExercise({ ...ex, nameEs: item.titleEs })}
                  className="shrink-0 focus:outline-none"
                >
                  <ExerciseMedia
                    imgPath={ex.img}
                    gifPath={ex.gif}
                    alt={item.titleEs}
                    animate={isAnimated}
                    showGifBadge
                    size="sm"
                    className="w-28 h-28 sm:w-32 sm:h-32"
                  />
                </button>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${jointMeta.badgeClass}`}
                    >
                      {jointMeta.shortLabel}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${phaseInfo.cls}`}
                    >
                      {phaseInfo.label}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectExercise({ ...ex, nameEs: item.titleEs })}
                    className="text-left focus:outline-none group"
                  >
                    <h3 className="font-display font-bold text-sm sm:text-base theme-text leading-snug group-hover:text-teal-500 transition-colors">
                      {item.titleEs}
                    </h3>
                  </button>

                  <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-600 dark:text-teal-300 bg-teal-500/12 px-2 py-0.5 rounded-md">
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>{item.prescription}</span>
                  </div>
                </div>
              </div>

              <div className="px-4 pb-4 space-y-3 flex-1 flex flex-col">
                <p className="text-xs leading-relaxed theme-muted">{item.benefit}</p>

                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider theme-muted">
                    Sirve para estos músculos y zonas
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {item.musclesServed.map((m) => (
                      <span
                        key={m}
                        className="px-2 py-0.5 rounded-md text-[11px] font-medium theme-soft theme-text"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-auto pt-3 border-t theme-border flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectExercise({ ...ex, nameEs: item.titleEs })}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl text-xs font-semibold theme-soft theme-text hover:opacity-85 transition-opacity cursor-pointer"
                  >
                    Ver pasos y GIF
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddToRoutine({ ...ex, nameEs: item.titleEs })}
                    className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl text-xs font-bold bg-teal-500 hover:bg-teal-400 text-stone-950 transition-colors cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                    Rutina
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
