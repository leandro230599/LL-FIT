import React, { useState } from 'react';
import { Heart, Plus, Dumbbell, ChevronRight } from 'lucide-react';
import type { Exercise } from '../types';
import { MUSCLE_GROUP_MAP } from '../data/constants';
import { ExerciseMedia } from './ExerciseMedia';

interface ExerciseCardProps {
  exercise: Exercise;
  isFavorite: boolean;
  alwaysAnimateGifs: boolean;
  onSelect: (exercise: Exercise) => void;
  onToggleFavorite: (id: string) => void;
  onAddToRoutine: (exercise: Exercise) => void;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = ({
  exercise,
  isFavorite,
  alwaysAnimateGifs,
  onSelect,
  onToggleFavorite,
  onAddToRoutine,
}) => {
  const [hovered, setHovered] = useState(false);
  const groupMeta = MUSCLE_GROUP_MAP[exercise.group];

  return (
    <article
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group relative flex flex-col bg-white dark:bg-[#161312] border border-stone-200/80 dark:border-white/[0.08] rounded-2xl overflow-hidden shadow-xs hover:shadow-xl hover:shadow-black/15 dark:hover:border-orange-500/40 transition-all duration-200"
    >
      {/* Media Area */}
      <div className="relative p-3 pb-0">
        <button
          type="button"
          onClick={() => onSelect(exercise)}
          className="block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded-xl"
        >
          <ExerciseMedia
            imgPath={exercise.img}
            gifPath={exercise.gif}
            alt={exercise.nameEs}
            animate={alwaysAnimateGifs || hovered}
            showGifBadge
            className="aspect-square w-full"
          />
        </button>

        {/* Favorite Floating Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(exercise.id);
          }}
          aria-label={isFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}
          className={`absolute top-5 right-5 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md transition-all cursor-pointer ${
            isFavorite
              ? 'bg-rose-500 text-white shadow-md shadow-rose-500/30'
              : 'bg-stone-900/65 text-white/90 hover:bg-stone-900/90'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 p-3.5 pt-3 gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${groupMeta.badgeClass}`}
          >
            {groupMeta.shortLabel}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-stone-100 dark:bg-white/[0.06] text-stone-600 dark:text-stone-300 truncate max-w-[140px]">
            <Dumbbell className="w-3 h-3 shrink-0 opacity-70" />
            <span className="truncate">{exercise.equipmentEs}</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelect(exercise)}
          className="text-left focus:outline-none group/title"
        >
          <h3 className="font-semibold text-[15px] leading-snug text-stone-900 dark:text-white group-hover/title:text-orange-600 dark:group-hover/title:text-orange-400 transition-colors line-clamp-2">
            {exercise.nameEs}
          </h3>
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 truncate">
            {exercise.targetEs}
          </p>
        </button>

        <div className="mt-auto pt-2 flex items-center gap-2 border-t border-stone-100 dark:border-white/[0.06]">
          <button
            type="button"
            onClick={() => onSelect(exercise)}
            className="flex-1 inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl text-xs font-semibold text-stone-700 dark:text-stone-200 bg-stone-100 hover:bg-stone-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.11] transition-colors cursor-pointer"
          >
            Ver técnica
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onAddToRoutine(exercise)}
            title="Agregar a una rutina"
            className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl text-xs font-bold bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Rutina</span>
          </button>
        </div>
      </div>
    </article>
  );
};
