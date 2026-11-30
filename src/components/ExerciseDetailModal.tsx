import React, { useState, useEffect } from 'react';
import {
  X,
  Heart,
  Plus,
  Dumbbell,
  Target,
  Layers,
  Play,
  Pause,
  CheckCircle2,
} from 'lucide-react';
import type { Exercise } from '../types';
import { MUSCLE_GROUP_MAP } from '../data/constants';
import { ExerciseMedia } from './ExerciseMedia';
import { MuscleMapSvg } from './MuscleMapSvg';

interface ExerciseDetailModalProps {
  exercise: Exercise | null;
  isFavorite: boolean;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onAddToRoutine: (exercise: Exercise) => void;
}

export const ExerciseDetailModal: React.FC<ExerciseDetailModalProps> = ({
  exercise,
  isFavorite,
  onClose,
  onToggleFavorite,
  onAddToRoutine,
}) => {
  const [playingGif, setPlayingGif] = useState(true);

  useEffect(() => {
    setPlayingGif(true);
  }, [exercise?.id]);

  useEffect(() => {
    if (!exercise) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exercise, onClose]);

  if (!exercise) return null;

  const groupMeta = MUSCLE_GROUP_MAP[exercise.group];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-stone-950/80 backdrop-blur-sm p-0 md:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="exercise-detail-title"
        className="w-full md:max-w-4xl max-h-[93vh] bg-white dark:bg-[#161312] border-t md:border border-stone-200 dark:border-white/10 rounded-t-3xl md:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-stone-200/80 dark:border-white/[0.08] shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold border ${groupMeta.badgeClass}`}
              >
                {groupMeta.label}
              </span>
              <span className="text-xs text-stone-400 font-mono">#{exercise.id}</span>
            </div>
            <h2
              id="exercise-detail-title"
              className="font-display font-bold text-xl sm:text-2xl text-stone-900 dark:text-white leading-tight"
            >
              {exercise.nameEs}
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
              Nombre internacional: {exercise.nameEn}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle"
            className="w-9 h-9 rounded-full flex items-center justify-center text-stone-500 hover:bg-stone-100 dark:hover:bg-white/10 shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body - scrollable split layout on tablet/desktop */}
        <div className="overflow-y-auto flex-1 p-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Left column: GIF + Muscle Diagram */}
            <div className="md:col-span-5 space-y-4">
              <div className="relative">
                <ExerciseMedia
                  imgPath={exercise.img}
                  gifPath={exercise.gif}
                  alt={exercise.nameEs}
                  animate={playingGif}
                  size="lg"
                  className="aspect-square w-full max-w-[320px] mx-auto shadow-md"
                />
                <button
                  type="button"
                  onClick={() => setPlayingGif((v) => !v)}
                  className="absolute bottom-3 right-3 sm:right-6 md:right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-stone-900/85 hover:bg-stone-900 text-white backdrop-blur-md shadow-md cursor-pointer"
                >
                  {playingGif ? (
                    <>
                      <Pause className="w-3.5 h-3.5 text-orange-400" />
                      Pausar GIF
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 text-orange-400 fill-current" />
                      Ver GIF
                    </>
                  )}
                </button>
              </div>

              {/* Muscle map card */}
              <div className="p-4 rounded-2xl bg-stone-50 dark:bg-white/[0.03] border border-stone-200/80 dark:border-white/[0.07]">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 text-center mb-3">
                  Mapa muscular activo
                </p>
                <MuscleMapSvg target={exercise.target} secondary={exercise.secondary} />
              </div>
            </div>

            {/* Right column: Info + Steps */}
            <div className="md:col-span-7 space-y-5">
              {/* Quick metadata cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-white/[0.04] border border-stone-200/80 dark:border-white/[0.07] flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-orange-500/15 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
                    <Target className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-stone-500 dark:text-stone-400">
                      Músculo principal
                    </p>
                    <p className="text-sm font-bold text-stone-900 dark:text-white mt-0.5">
                      {exercise.targetEs}
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-white/[0.04] border border-stone-200/80 dark:border-white/[0.07] flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-sky-400/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                    <Dumbbell className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-stone-500 dark:text-stone-400">
                      Equipamiento
                    </p>
                    <p className="text-sm font-bold text-stone-900 dark:text-white mt-0.5">
                      {exercise.equipmentEs}
                    </p>
                  </div>
                </div>
              </div>

              {/* Secondary Muscles */}
              {exercise.secondaryEs.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-2">
                    <Layers className="w-3.5 h-3.5" />
                    Músculos secundarios involucrados
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {exercise.secondaryEs.map((muscle, idx) => (
                      <span
                        key={`${muscle}-${idx}`}
                        className="px-2.5 py-1 rounded-lg text-xs font-medium bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/20"
                      >
                        {muscle}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Step by step instructions */}
              <div>
                <h3 className="flex items-center gap-2 font-display font-bold text-base text-stone-900 dark:text-white mb-3">
                  <CheckCircle2 className="w-4 h-4 text-orange-500 dark:text-orange-400" />
                  Cómo realizar el ejercicio paso a paso
                </h3>
                {exercise.steps.length > 0 ? (
                  <ol className="space-y-2.5">
                    {exercise.steps.map((step, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-3 p-3 rounded-xl bg-stone-50 dark:bg-white/[0.03] border border-stone-200/70 dark:border-white/[0.06]"
                      >
                        <span className="w-6 h-6 rounded-full bg-orange-500 text-white font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                          {i + 1}
                        </span>
                        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-200">
                          {step}
                        </p>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-sm text-stone-500 dark:text-stone-400">
                    Seguí el movimiento mostrado en la animación manteniendo el control postural y la respiración constante.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Footer Action Bar */}
        <div className="px-5 py-3.5 border-t border-stone-200/80 dark:border-white/[0.08] bg-stone-50/90 dark:bg-[#120F0E] flex items-center gap-3 shrink-0 pb-safe">
          <button
            type="button"
            onClick={() => onToggleFavorite(exercise.id)}
            className={`inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
              isFavorite
                ? 'bg-rose-500/15 border-rose-500/30 text-rose-600 dark:text-rose-400'
                : 'bg-white dark:bg-white/[0.06] border-stone-200 dark:border-white/10 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-white/10'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
            <span className="hidden sm:inline">{isFavorite ? 'En favoritos' : 'Favorito'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onAddToRoutine(exercise);
            }}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl text-sm font-bold bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white shadow-lg shadow-orange-500/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            Agregar a mi rutina
          </button>
        </div>
      </div>
    </div>
  );
};
