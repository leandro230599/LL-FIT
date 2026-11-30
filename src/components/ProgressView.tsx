import React, { useMemo, useState } from 'react';
import {
  Heart,
  History,
  Trophy,
  Flame,
  Clock,
  Weight,
  Trash2,
} from 'lucide-react';
import type { Exercise, WorkoutLog } from '../types';
import { MUSCLE_GROUP_MAP } from '../data/constants';
import { formatDuration } from '../utils/storage';
import { ExerciseCard } from './ExerciseCard';

interface ProgressViewProps {
  exercises: Exercise[];
  favorites: Set<string>;
  history: WorkoutLog[];
  onSelectExercise: (ex: Exercise) => void;
  onToggleFavorite: (id: string) => void;
  onAddToRoutine: (ex: Exercise) => void;
  onDeleteLog: (id: string) => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  exercises,
  favorites,
  history,
  onSelectExercise,
  onToggleFavorite,
  onAddToRoutine,
  onDeleteLog,
}) => {
  const [subTab, setSubTab] = useState<'favorites' | 'history'>('favorites');

  const favoriteExercises = useMemo(
    () => exercises.filter((e) => favorites.has(e.id)),
    [exercises, favorites]
  );

  const summary = useMemo(() => {
    const totalWorkouts = history.length;
    const totalVolume = history.reduce((acc, h) => acc + h.totalVolumeKg, 0);
    const totalSeconds = history.reduce((acc, h) => acc + h.durationSec, 0);
    const totalSets = history.reduce((acc, h) => acc + h.totalSets, 0);
    return { totalWorkouts, totalVolume, totalSeconds, totalSets };
  }, [history]);

  return (
    <div className="space-y-6">
      {/* Header + Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
            Favoritos y Progreso
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Tus ejercicios guardados y el historial de sesiones completadas.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-2xl bg-slate-200/70 dark:bg-white/[0.06] self-start">
          <button
            type="button"
            onClick={() => setSubTab('favorites')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              subTab === 'favorites'
                ? 'bg-white dark:bg-lime-400 text-slate-950 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Heart className="w-4 h-4" />
            Favoritos ({favoriteExercises.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              subTab === 'history'
                ? 'bg-white dark:bg-lime-400 text-slate-950 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <History className="w-4 h-4" />
            Historial ({history.length})
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#11151F] border border-slate-200/80 dark:border-white/[0.08]">
          <div className="w-8 h-8 rounded-xl bg-lime-400/15 text-lime-600 dark:text-lime-400 flex items-center justify-center mb-2">
            <Trophy className="w-4 h-4" />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Sesiones</p>
          <p className="font-display font-bold text-2xl text-slate-900 dark:text-white tabular-nums">
            {summary.totalWorkouts}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#11151F] border border-slate-200/80 dark:border-white/[0.08]">
          <div className="w-8 h-8 rounded-xl bg-sky-400/15 text-sky-600 dark:text-sky-400 flex items-center justify-center mb-2">
            <Weight className="w-4 h-4" />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Volumen total</p>
          <p className="font-display font-bold text-2xl text-slate-900 dark:text-white tabular-nums">
            {summary.totalVolume.toLocaleString('es-AR')} <span className="text-sm font-semibold">kg</span>
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#11151F] border border-slate-200/80 dark:border-white/[0.08]">
          <div className="w-8 h-8 rounded-xl bg-amber-400/15 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-2">
            <Flame className="w-4 h-4" />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Series logradas</p>
          <p className="font-display font-bold text-2xl text-slate-900 dark:text-white tabular-nums">
            {summary.totalSets}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#11151F] border border-slate-200/80 dark:border-white/[0.08]">
          <div className="w-8 h-8 rounded-xl bg-violet-400/15 text-violet-600 dark:text-violet-400 flex items-center justify-center mb-2">
            <Clock className="w-4 h-4" />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Tiempo entrenado</p>
          <p className="font-display font-bold text-2xl text-slate-900 dark:text-white tabular-nums">
            {Math.round(summary.totalSeconds / 60)} <span className="text-sm font-semibold">min</span>
          </p>
        </div>
      </div>

      {/* Subtab Content */}
      {subTab === 'favorites' ? (
        favoriteExercises.length === 0 ? (
          <div className="p-10 rounded-3xl bg-white dark:bg-[#11151F] border border-slate-200/80 dark:border-white/[0.08] text-center space-y-2">
            <Heart className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="font-bold text-slate-900 dark:text-white">
              Todavía no guardaste favoritos
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Tocá el corazón en cualquier ejercicio del catálogo para tenerlo siempre a mano.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {favoriteExercises.map((ex) => (
              <ExerciseCard
                key={ex.id}
                exercise={ex}
                isFavorite={true}
                alwaysAnimateGifs={false}
                onSelect={onSelectExercise}
                onToggleFavorite={onToggleFavorite}
                onAddToRoutine={onAddToRoutine}
              />
            ))}
          </div>
        )
      ) : history.length === 0 ? (
        <div className="p-10 rounded-3xl bg-white dark:bg-[#11151F] border border-slate-200/80 dark:border-white/[0.08] text-center space-y-2">
          <History className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="font-bold text-slate-900 dark:text-white">
            Aún no registraste sesiones completadas
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Iniciá una rutina desde la pestaña &quot;Entrenar&quot; y al finalizar aparecerá acá tu resumen.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((log) => (
            <div
              key={log.id}
              className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#11151F] border border-slate-200/80 dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-400">
                  {new Date(log.date).toLocaleDateString('es-AR', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
                <h3 className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                  {log.routineName}
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {log.muscleGroups.map((g) => {
                    const meta = MUSCLE_GROUP_MAP[g];
                    return (
                      <span
                        key={g}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${meta.badgeClass}`}
                      >
                        {meta.shortLabel}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-white/[0.06]">
                <div className="flex items-center gap-4 text-right">
                  <div>
                    <p className="text-[10px] uppercase text-slate-400 font-semibold">Duración</p>
                    <p className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatDuration(log.durationSec)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-slate-400 font-semibold">Series</p>
                    <p className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                      {log.totalSets}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-slate-400 font-semibold">Volumen</p>
                    <p className="text-sm font-bold tabular-nums text-lime-600 dark:text-lime-400">
                      {log.totalVolumeKg.toLocaleString('es-AR')} kg
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteLog(log.id)}
                  title="Eliminar registro"
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
