import React, { useMemo, useState } from 'react';
import {
  Activity,
  PlayCircle,
  Sparkles,
  Clock,
  ChevronRight,
  Plus,
  ShieldCheck,
  RotateCcw,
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
  onSelectExercise: (ex: Exercise) => void;
  onAddToRoutine: (ex: Exercise) => void;
}

const PHASE_LABELS: Record<'calentamiento' | 'enfriamiento' | 'ambos', { label: string; cls: string }> = {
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
  onSelectExercise,
  onAddToRoutine,
}) => {
  const [selectedJoint, setSelectedJoint] = useState<JointId>('all');
  const [trainingGroup, setTrainingGroup] = useState<MuscleGroupId>('all');
  const [phaseFilter, setPhaseFilter] = useState<'all' | 'calentamiento' | 'enfriamiento'>('all');
  const [alwaysAnimateGifs, setAlwaysAnimateGifs] = useState(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const jointCounts = useMemo(() => {
    const counts: Record<string, number> = { all: JOINT_MOBILITY_ITEMS.length };
    for (const item of JOINT_MOBILITY_ITEMS) {
      counts[item.joint] = (counts[item.joint] || 0) + 1;
    }
    return counts;
  }, []);

  const filtered = useMemo(() => {
    return JOINT_MOBILITY_ITEMS.filter((item) => {
      if (selectedJoint !== 'all' && item.joint !== selectedJoint) return false;
      if (trainingGroup !== 'all' && !item.idealBefore.includes(trainingGroup)) return false;
      if (phaseFilter === 'calentamiento' && item.phase === 'enfriamiento') return false;
      if (phaseFilter === 'enfriamiento' && item.phase === 'calentamiento') return false;
      return true;
    });
  }, [selectedJoint, trainingGroup, phaseFilter]);

  const hasFilters = selectedJoint !== 'all' || trainingGroup !== 'all' || phaseFilter !== 'all';

  const resetFilters = () => {
    setSelectedJoint('all');
    setTrainingGroup('all');
    setPhaseFilter('all');
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1D1410] via-[#101B1C] to-[#0D191A] border border-stone-800/80 dark:border-white/[0.08] p-5 sm:p-7 text-white shadow-xl">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-emerald-400/15 blur-3xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-14 w-48 h-48 rounded-full bg-orange-500/10 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-400/15 border border-emerald-400/30 text-emerald-300 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{JOINT_MOBILITY_ITEMS.length} movimientos articulares con GIF demostrativo</span>
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight leading-tight">
              Movilidad Articular y Calentamiento
            </h1>
            <p className="text-sm text-stone-300/90 leading-relaxed">
              Lubricá tus articulaciones antes de entrenar y descargá tensión al terminar. Elegí por articulación o indicá qué grupo muscular vas a entrenar hoy.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAlwaysAnimateGifs((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold border whitespace-nowrap transition-all cursor-pointer ${
                alwaysAnimateGifs
                  ? 'bg-teal-500 text-stone-950 border-teal-400'
                  : 'bg-white/10 text-white border-white/15 hover:bg-white/15'
              }`}
            >
              <PlayCircle className="w-4 h-4 shrink-0" />
              <span>{alwaysAnimateGifs ? 'GIFs animados' : 'Animar GIFs'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Filter 1: By Joint */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-orange-500 dark:text-orange-400" />
            Filtrar por articulación
          </h2>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'calentamiento', 'enfriamiento'] as const).map((ph) => (
              <button
                key={ph}
                type="button"
                onClick={() => setPhaseFilter(ph)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  phaseFilter === ph
                    ? 'bg-stone-900 dark:bg-orange-500 text-white'
                    : 'bg-white dark:bg-[#161312] border border-stone-200 dark:border-white/10 text-stone-600 dark:text-stone-300'
                }`}
              >
                {ph === 'all' ? 'Todos' : ph === 'calentamiento' ? 'Pre-entreno' : 'Post-entreno'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
          {JOINT_CATEGORIES.map((joint) => {
            const active = selectedJoint === joint.id;
            return (
              <button
                key={joint.id}
                type="button"
                onClick={() => setSelectedJoint(joint.id)}
                className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                  active
                    ? 'bg-teal-500 text-stone-950 border-teal-400 shadow-md shadow-teal-500/20'
                    : 'bg-white dark:bg-[#161312] text-stone-700 dark:text-stone-200 border-stone-200/90 dark:border-white/[0.08] hover:border-stone-300 dark:hover:border-white/20'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: active ? '#090B10' : joint.accent }}
                />
                <span>{joint.shortLabel}</span>
                <span
                  className={`text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded-md ${
                    active
                      ? 'bg-black/20 text-white'
                      : 'bg-stone-100 dark:bg-white/[0.07] text-stone-500 dark:text-stone-400'
                  }`}
                >
                  {jointCounts[joint.id] || 0}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filter 2: "What are you training today?" */}
      <section className="p-4 rounded-2xl bg-white dark:bg-[#161312] border border-stone-200/80 dark:border-white/[0.08] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-stone-700 dark:text-stone-200 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-orange-500 dark:text-orange-400" />
            ¿Qué grupo muscular vas a entrenar hoy? (arma tu entrada en calor)
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Limpiar
            </button>
          )}
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap">
          {MUSCLE_GROUPS.map((g) => {
            const active = trainingGroup === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setTrainingGroup(g.id)}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-stone-900 dark:bg-orange-500 text-white'
                    : 'bg-stone-100 dark:bg-white/[0.06] text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-white/10'
                }`}
              >
                {g.id === 'all' ? 'Todos los grupos' : `Antes de ${g.shortLabel}`}
              </button>
            );
          })}
        </div>
      </section>

      {/* Results count */}
      <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400">
        Mostrando{' '}
        <strong className="text-stone-900 dark:text-white tabular-nums">{filtered.length}</strong>{' '}
        movimientos articulares
      </p>

      {/* Mobility Grid */}
      {filtered.length === 0 ? (
        <div className="p-10 rounded-3xl bg-white dark:bg-[#161312] border border-stone-200/80 dark:border-white/[0.08] text-center space-y-3">
          <p className="font-bold text-stone-900 dark:text-white">
            No hay movimientos con esa combinación exacta de filtros
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 rounded-xl bg-orange-500 text-white font-bold text-xs cursor-pointer"
          >
            Ver todos los movimientos articulares
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const ex = exerciseMap.get(item.exerciseId);
            if (!ex) return null;
            const jointMeta = JOINT_META_MAP[item.joint];
            const phaseInfo = PHASE_LABELS[item.phase];
            const isAnimated = alwaysAnimateGifs || hoveredId === item.exerciseId;

            return (
              <article
                key={item.exerciseId}
                onMouseEnter={() => setHoveredId(item.exerciseId)}
                onMouseLeave={() => setHoveredId(null)}
                className="flex flex-col rounded-2xl bg-white dark:bg-[#161312] border border-stone-200/80 dark:border-white/[0.08] overflow-hidden shadow-xs hover:border-orange-500/40 transition-all"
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
                      <h3 className="font-display font-bold text-sm sm:text-base text-stone-900 dark:text-white leading-snug group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                        {item.titleEs}
                      </h3>
                    </button>

                    <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-700 dark:text-orange-300 bg-orange-500/12 px-2 py-0.5 rounded-md">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>{item.prescription}</span>
                    </div>
                  </div>
                </div>

                {/* Benefit & Muscles Served */}
                <div className="px-4 pb-4 space-y-3 flex-1 flex flex-col">
                  <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                    {item.benefit}
                  </p>

                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                      Músculos y zonas que prepara
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {item.musclesServed.map((m) => (
                        <span
                          key={m}
                          className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-stone-100 dark:bg-white/[0.06] text-stone-700 dark:text-stone-200"
                        >
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-auto pt-3 border-t border-stone-100 dark:border-white/[0.06] flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectExercise({ ...ex, nameEs: item.titleEs })}
                      className="flex-1 inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 dark:bg-white/[0.06] dark:hover:bg-white/10 text-stone-700 dark:text-stone-200 transition-colors cursor-pointer"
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
      )}
    </div>
  );
};
