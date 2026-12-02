import React, { useState } from 'react';
import { Heart, Plus, Dumbbell, ChevronRight, Check } from 'lucide-react';
import type { Exercise } from '../types';
import { MUSCLE_GROUP_MAP } from '../data/constants';
import { ExerciseMedia } from './ExerciseMedia';

interface ExerciseCardProps {
  exercise: Exercise;
  isFavorite: boolean;
  alwaysAnimateGifs: boolean;
  pickerMode?: boolean;
  isAddedInPicker?: boolean;
  onSelect: (exercise: Exercise) => void;
  onToggleFavorite: (id: string) => void;
  onAddToRoutine: (exercise: Exercise) => void;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = ({
  exercise,
  isFavorite,
  alwaysAnimateGifs,
  pickerMode = false,
  isAddedInPicker = false,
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
      className={`group relative flex flex-col theme-card border rounded-2xl overflow-hidden shadow-xs hover:shadow-xl hover:shadow-black/15 transition-all duration-200 ${
        isAddedInPicker ? 'theme-accent-border ring-1 ring-[var(--accent)]/40' : ''
      }`}
    >
      {/* Media Area */}
      <div className="relative p-3 pb-0">
        <button
          type="button"
          onClick={() => onSelect(exercise)}
          className="block w-full text-left focus:outline-none rounded-xl"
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
              : 'bg-black/60 text-white/90 hover:bg-black/85'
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
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium theme-soft theme-muted truncate max-w-[140px]">
            <Dumbbell className="w-3 h-3 shrink-0 opacity-70" />
            <span className="truncate">{exercise.equipmentEs}</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelect(exercise)}
          className="text-left focus:outline-none group/title"
        >
          <h3 className="font-semibold text-[15px] leading-snug theme-text group-hover/title:text-[var(--accent-text)] transition-colors line-clamp-2">
            {exercise.nameEs}
          </h3>
          <p className="text-xs theme-muted mt-0.5 truncate">{exercise.targetEs}</p>
        </button>

        <div className="mt-auto pt-2 flex items-center gap-2 border-t theme-border">
          <button
            type="button"
            onClick={() => onSelect(exercise)}
            className="flex-1 inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl text-xs font-semibold theme-soft theme-text hover:opacity-85 transition-opacity cursor-pointer"
          >
            Ver técnica
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onAddToRoutine(exercise)}
            title={pickerMode ? 'Sumar directo a esta rutina' : 'Agregar a una rutina'}
            className={`inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
              isAddedInPicker
                ? 'theme-accent-soft theme-accent-text border'
                : 'theme-accent-btn'
            }`}
          >
            {isAddedInPicker ? (
              <>
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>Agregado</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>{pickerMode ? 'Agregar' : 'Rutina'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};
