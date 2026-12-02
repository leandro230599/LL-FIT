import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trophy,
  TrendingUp,
  Scale,
  History,
  Heart,
  Trash2,
  Search,
  Download,
  Award,
  Flame,
  Clock,
  Weight,
  X,
} from 'lucide-react';
import type {
  BodyWeightEntry,
  Exercise,
  WeightEntry,
  WorkoutLog,
} from '../types';
import { MUSCLE_GROUP_MAP } from '../data/constants';
import { calculateEstimated1RM, formatDuration } from '../utils/storage';
import { ExerciseMedia } from './ExerciseMedia';
import { ExerciseCard } from './ExerciseCard';

interface WeightTrackerViewProps {
  exercises: Exercise[];
  exerciseMap: Map<string, Exercise>;
  weightEntries: WeightEntry[];
  bodyWeightEntries: BodyWeightEntry[];
  history: WorkoutLog[];
  favorites: Set<string>;
  onAddWeightEntry: (entry: Omit<WeightEntry, 'id' | 'estimated1RM'>) => void;
  onDeleteWeightEntry: (id: string) => void;
  onAddBodyWeight: (entry: Omit<BodyWeightEntry, 'id'>) => void;
  onDeleteBodyWeight: (id: string) => void;
  onDeleteWorkoutLog: (id: string) => void;
  onSelectExercise: (ex: Exercise) => void;
  onToggleFavorite: (id: string) => void;
  onAddToRoutine: (ex: Exercise) => void;
}

const QUICK_EXERCISES = [
  { id: '0025', label: 'Press banca' },
  { id: '0043', label: 'Sentadilla' },
  { id: '0032', label: 'Peso muerto' },
  { id: '0405', label: 'Press hombros' },
  { id: '0027', label: 'Remo barra' },
  { id: '0447', label: 'Curl barra EZ' },
];

interface ProgressionChartProps {
  points: { label: string; value: number; subLabel?: string }[];
  unit: string;
  accent?: string;
}

const ProgressionChart: React.FC<ProgressionChartProps> = ({
  points,
  unit,
  accent = 'var(--accent)',
}) => {
  if (points.length === 0) return null;

  const width = 520;
  const height = 180;
  const padX = 42;
  const padY = 24;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const values = points.map((p) => p.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const spread = rawMax - rawMin || Math.max(5, rawMax * 0.15);
  const minVal = Math.max(0, rawMin - spread * 0.2);
  const maxVal = rawMax + spread * 0.2;

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? padX + innerW / 2
        : padX + (idx / (points.length - 1)) * innerW;
    const y = padY + innerH - ((p.value - minVal) / (maxVal - minVal || 1)) * innerH;
    return { ...p, x, y };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(height - padY).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(height - padY).toFixed(1)} Z`
      : '';

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[300px] h-44 select-none"
        role="img"
        aria-label="Gráfico de evolución"
      >
        {/* Horizontal grid lines */}
        {[0, 0.5, 1].map((ratio) => {
          const y = padY + innerH * (1 - ratio);
          const val = (minVal + (maxVal - minVal) * ratio).toFixed(1);
          return (
            <g key={ratio}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.12"
                strokeDasharray="4 4"
              />
              <text
                x={padX - 6}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-semibold"
              >
                {val}
              </text>
            </g>
          );
        })}

        {areaPath && (
          <path d={areaPath} fill={accent} fillOpacity="0.12" />
        )}

        {coords.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke={accent}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {coords.map((c, i) => (
          <g key={`${c.label}-${i}`}>
            <circle
              cx={c.x}
              cy={c.y}
              r="5"
              fill={accent}
              stroke="#090B10"
              strokeWidth="2"
            />
            <text
              x={c.x}
              y={c.y - 10}
              textAnchor="middle"
              className="fill-slate-900 dark:fill-white text-[10px] font-bold"
            >
              {c.value}
              {unit}
            </text>
            <text
              x={c.x}
              y={height - 6}
              textAnchor="middle"
              className="fill-slate-400 text-[9px] font-medium"
            >
              {c.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};

export const WeightTrackerView: React.FC<WeightTrackerViewProps> = ({
  exercises,
  exerciseMap,
  weightEntries,
  bodyWeightEntries,
  history,
  favorites,
  onAddWeightEntry,
  onDeleteWeightEntry,
  onAddBodyWeight,
  onDeleteBodyWeight,
  onDeleteWorkoutLog,
  onSelectExercise,
  onToggleFavorite,
  onAddToRoutine,
}) => {
  const [subTab, setSubTab] = useState<'weights' | 'body' | 'sessions' | 'favorites'>('weights');

  // New weight entry form state
  const [selectedExId, setSelectedExId] = useState<string>('0025');
  const [exQuery, setExQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [entryDate, setEntryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [weightKg, setWeightKg] = useState<number>(40);
  const [weightUnit, setWeightUnit] = useState<'kg' | 'ladrillos'>('kg');
  const [reps, setReps] = useState<number>(8);
  const [sets, setSets] = useState<number>(4);
  const [rpe, setRpe] = useState<number>(8);
  const [notes, setNotes] = useState('');

  // Selected exercise for chart/history inspection
  const [inspectedExId, setInspectedExId] = useState<string | null>(null);

  // Body weight form state
  const [bwDate, setBwDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [bwKg, setBwKg] = useState<number>(75);
  const [bwNotes, setBwNotes] = useState('');

  const selectedExercise = exerciseMap.get(selectedExId) || null;
  const live1RM = calculateEstimated1RM(weightKg, reps);
  const liveVolume = Math.round(weightKg * reps * sets);

  const searchSuggestions = useMemo(() => {
    const q = exQuery
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    if (!q) return exercises.slice(0, 8);
    return exercises
      .filter((e) => {
        const text = `${e.nameEs} ${e.nameEn} ${e.targetEs}`
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        return text.includes(q);
      })
      .slice(0, 8);
  }, [exercises, exQuery]);

  // Group weight entries by exercise for PR cards
  const exercisePRs = useMemo(() => {
    const grouped = new Map<string, WeightEntry[]>();
    for (const entry of weightEntries) {
      const list = grouped.get(entry.exerciseId) || [];
      list.push(entry);
      grouped.set(entry.exerciseId, list);
    }

    const list = Array.from(grouped.entries()).map(([exerciseId, items]) => {
      const sorted = [...items].sort((a, b) => a.date.localeCompare(b.date));
      const maxWeight = Math.max(...sorted.map((i) => i.weightKg));
      const best1RM = Math.max(...sorted.map((i) => i.estimated1RM));
      const firstWeight = sorted[0].weightKg;
      const latest = sorted[sorted.length - 1];
      const delta = Math.round((latest.weightKg - firstWeight) * 10) / 10;
      return {
        exerciseId,
        exercise: exerciseMap.get(exerciseId) || null,
        entries: sorted,
        maxWeight,
        best1RM,
        latest,
        delta,
      };
    });

    return list.sort((a, b) => b.latest.date.localeCompare(a.latest.date));
  }, [weightEntries, exerciseMap]);

  const activeInspected =
    exercisePRs.find((p) => p.exerciseId === inspectedExId) || exercisePRs[0] || null;

  const sortedBodyWeight = useMemo(
    () => [...bodyWeightEntries].sort((a, b) => a.date.localeCompare(b.date)),
    [bodyWeightEntries]
  );

  const favoriteExercises = useMemo(
    () => exercises.filter((e) => favorites.has(e.id)),
    [exercises, favorites]
  );

  const handleWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExId || weightKg < 0 || reps <= 0) return;
    onAddWeightEntry({
      exerciseId: selectedExId,
      date: entryDate,
      weightKg,
      weightUnit,
      reps,
      sets: Math.max(1, sets),
      rpe,
      notes: notes.trim() || undefined,
    });
    setInspectedExId(selectedExId);
    setNotes('');
  };

  const handleBodyWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (bwKg <= 0) return;
    onAddBodyWeight({
      date: bwDate,
      weightKg: bwKg,
      notes: bwNotes.trim() || undefined,
    });
    setBwNotes('');
  };

  const handleExportLogs = () => {
    const payload = {
      app: 'LL FIT',
      exportedAt: new Date().toISOString(),
      weightEntries,
      bodyWeightEntries,
      workoutHistory: history,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ll-fit-registro-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-stone-900 dark:text-white">
            Registro de Pesos y Progreso
          </h1>
          <p className="text-sm text-stone-500 dark:text-stone-400 mt-0.5">
            Anotá tus cargas, seguí tus récords personales (PR), peso corporal y evolución gráfica.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportLogs}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl theme-card border border-stone-200 dark:border-white/10 text-xs sm:text-sm font-semibold text-stone-700 dark:text-stone-200 hover:theme-accent-border/50 self-start sm:self-auto cursor-pointer"
        >
          <Download className="w-4 h-4 theme-accent-text" />
          Exportar registros
        </button>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar p-1 rounded-2xl bg-stone-200/70 dark:bg-white/[0.06] sm:inline-flex">
        {[
          { id: 'weights', label: `Pesos y PRs (${weightEntries.length})`, icon: TrendingUp },
          { id: 'body', label: 'Peso corporal', icon: Scale },
          { id: 'sessions', label: `Sesiones (${history.length})`, icon: History },
          { id: 'favorites', label: `Favoritos (${favoriteExercises.length})`, icon: Heart },
        ].map((item) => {
          const Icon = item.icon;
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id as typeof subTab)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? 'bg-white dark:theme-accent-solid shadow-xs'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* SUBTAB 1: WEIGHT LOG & PR TRACKER */}
      {subTab === 'weights' && (
        <div className="space-y-6">
          {/* Quick KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl theme-card border border-stone-200/80 dark:border-white/[0.08]">
              <div className="w-8 h-8 rounded-xl theme-accent-soft theme-accent-text flex items-center justify-center mb-2">
                <Award className="w-4 h-4" />
              </div>
              <p className="text-xs text-stone-500 dark:text-stone-400 font-medium">Ejercicios medidos</p>
              <p className="font-display font-bold text-2xl text-stone-900 dark:text-white tabular-nums">
                {exercisePRs.length}
              </p>
            </div>
            <div className="p-4 rounded-2xl theme-card border border-stone-200/80 dark:border-white/[0.08]">
              <div className="w-8 h-8 rounded-xl bg-sky-400/15 text-sky-600 dark:text-sky-400 flex items-center justify-center mb-2">
                <TrendingUp className="w-4 h-4" />
              </div>
              <p className="text-xs text-stone-500 dark:text-stone-400 font-medium">Marcas anotadas</p>
              <p className="font-display font-bold text-2xl text-stone-900 dark:text-white tabular-nums">
                {weightEntries.length}
              </p>
            </div>
            <div className="p-4 rounded-2xl theme-card border border-stone-200/80 dark:border-white/[0.08]">
              <div className="w-8 h-8 rounded-xl bg-amber-400/15 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-2">
                <Weight className="w-4 h-4" />
              </div>
              <p className="text-xs text-stone-500 dark:text-stone-400 font-medium">Carga máxima</p>
              <p className="font-display font-bold text-2xl text-stone-900 dark:text-white tabular-nums">
                {weightEntries.length > 0
                  ? `${Math.max(...weightEntries.map((e) => e.weightKg))} kg`
                  : '—'}
              </p>
            </div>
            <div className="p-4 rounded-2xl theme-card border border-stone-200/80 dark:border-white/[0.08]">
              <div className="w-8 h-8 rounded-xl bg-violet-400/15 text-violet-600 dark:text-violet-400 flex items-center justify-center mb-2">
                <Trophy className="w-4 h-4" />
              </div>
              <p className="text-xs text-stone-500 dark:text-stone-400 font-medium">Mejor 1RM est.</p>
              <p className="font-display font-bold text-2xl text-stone-900 dark:text-white tabular-nums">
                {weightEntries.length > 0
                  ? `${Math.max(...weightEntries.map((e) => e.estimated1RM))} kg`
                  : '—'}
              </p>
            </div>
          </div>

          {/* Main Grid: Add Form + Chart / PRs */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Register new lift form */}
            <form
              onSubmit={handleWeightSubmit}
              className="lg:col-span-5 p-5 rounded-3xl theme-card border border-stone-200/80 dark:border-white/[0.08] space-y-4 shadow-sm"
            >
              <div>
                <h2 className="font-display font-bold text-lg text-stone-900 dark:text-white flex items-center gap-2">
                  <Plus className="w-5 h-5 theme-accent-text" />
                  Registrar nuevo peso
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  Guardá tu mejor serie del día para ver tu progresión.
                </p>
              </div>

              {/* Quick exercise shortcuts */}
              <div className="flex flex-wrap gap-1.5">
                {QUICK_EXERCISES.map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setSelectedExId(q.id);
                      setExQuery('');
                      setShowDropdown(false);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      selectedExId === q.id
                        ? 'theme-accent-solid'
                        : 'bg-stone-100 dark:bg-white/[0.06] text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-white/10'
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>

              {/* Searchable Exercise Selector */}
              <div className="relative">
                <label className="block text-xs font-semibold text-stone-500 dark:text-stone-400 mb-1">
                  Ejercicio
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={showDropdown ? exQuery : selectedExercise?.nameEs || ''}
                    onFocus={() => {
                      setShowDropdown(true);
                      setExQuery('');
                    }}
                    onChange={(e) => {
                      setExQuery(e.target.value);
                      setShowDropdown(true);
                    }}
                    placeholder="Buscar entre 1.324 ejercicios..."
                    className="w-full pl-9 pr-9 py-2.5 rounded-xl bg-stone-100 dark:bg-white/[0.06] border border-stone-200 dark:border-white/10 text-sm font-semibold text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                  {showDropdown && (
                    <button
                      type="button"
                      onClick={() => setShowDropdown(false)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone-400 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {showDropdown && (
                  <div className="absolute z-30 mt-1.5 w-full max-h-56 overflow-y-auto rounded-2xl bg-white dark:bg-[#1E1917] border border-stone-200 dark:border-white/15 shadow-2xl p-1.5 space-y-1">
                    {searchSuggestions.map((ex) => (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => {
                          setSelectedExId(ex.id);
                          setShowDropdown(false);
                          setExQuery('');
                        }}
                        className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-stone-100 dark:hover:bg-white/10 text-left cursor-pointer"
                      >
                        <ExerciseMedia
                          imgPath={ex.img}
                          gifPath={ex.gif}
                          alt={ex.nameEs}
                          animate={false}
                          size="sm"
                          className="w-9 h-9 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-stone-900 dark:text-white truncate">
                            {ex.nameEs}
                          </p>
                          <p className="text-[11px] text-stone-400 truncate">
                            {ex.targetEs} · {ex.equipmentEs}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Numeric inputs */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                      {weightUnit === 'ladrillos' ? 'Ladrillos' : 'Peso (kg)'}
                    </label>
                    <div className="inline-flex rounded-md theme-soft border p-0.5 text-[10px] font-bold">
                      <button
                        type="button"
                        onClick={() => setWeightUnit('kg')}
                        className={`px-1.5 py-0.5 rounded cursor-pointer ${
                          weightUnit === 'kg' ? 'theme-accent-solid' : 'theme-muted'
                        }`}
                      >
                        kg
                      </button>
                      <button
                        type="button"
                        onClick={() => setWeightUnit('ladrillos')}
                        className={`px-1.5 py-0.5 rounded cursor-pointer ${
                          weightUnit === 'ladrillos' ? 'theme-accent-solid' : 'theme-muted'
                        }`}
                      >
                        Ladr.
                      </button>
                    </div>
                  </div>
                  <input
                    type="number"
                    min={0}
                    step={weightUnit === 'ladrillos' ? 1 : 0.5}
                    required
                    value={weightKg}
                    onChange={(e) => setWeightKg(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-stone-100 dark:bg-white/[0.06] border border-stone-200 dark:border-white/10 text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-500 dark:text-stone-400 mb-1">
                    Repeticiones
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    required
                    value={reps}
                    onChange={(e) => setReps(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-stone-100 dark:bg-white/[0.06] border border-stone-200 dark:border-white/10 text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-500 dark:text-stone-400 mb-1">
                    Series
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={sets}
                    onChange={(e) => setSets(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-stone-100 dark:bg-white/[0.06] border border-stone-200 dark:border-white/10 text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-500 dark:text-stone-400 mb-1">
                    Fecha
                  </label>
                  <input
                    type="date"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-stone-100 dark:bg-white/[0.06] border border-stone-200 dark:border-white/10 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                </div>
              </div>

              {/* RPE & Notes */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-stone-500 dark:text-stone-400">
                    Esfuerzo percibido (RPE)
                  </span>
                  <span className="font-bold theme-accent-text tabular-nums">
                    {rpe} / 10
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={10}
                  step={0.5}
                  value={rpe}
                  onChange={(e) => setRpe(Number(e.target.value))}
                  className="w-full accent-[var(--accent)] cursor-pointer"
                />
              </div>

              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Nota opcional (ej: técnica limpia, subir 2.5 kg)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-stone-100 dark:bg-white/[0.06] border border-stone-200 dark:border-white/10 text-xs sm:text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />

              {/* Live Calculated Preview */}
              <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-stone-50 dark:bg-white/[0.04] border border-stone-200/70 dark:border-white/[0.06] text-center">
                <div>
                  <p className="text-[10px] font-bold uppercase text-stone-400">1RM Estimado</p>
                  <p className="font-display font-bold text-base theme-accent-text tabular-nums">
                    {live1RM} kg
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-stone-400">Volumen total</p>
                  <p className="font-display font-bold text-base text-stone-900 dark:text-white tabular-nums">
                    {liveVolume.toLocaleString('es-AR')} kg
                  </p>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-2xl theme-accent-btn font-bold text-sm shadow-lg shadow-orange-500/20 transition-all cursor-pointer"
              >
                Guardar marca en mi registro
              </button>
            </form>

            {/* Right: PR List + Interactive Evolution Chart */}
            <div className="lg:col-span-7 space-y-5">
              {exercisePRs.length === 0 ? (
                <div className="p-10 rounded-3xl theme-card border border-stone-200/80 dark:border-white/[0.08] text-center space-y-2">
                  <Trophy className="w-10 h-10 text-orange-500/70 mx-auto" />
                  <h3 className="font-display font-bold text-lg text-stone-900 dark:text-white">
                    Tu cuaderno de cargas está listo
                  </h3>
                  <p className="text-sm text-stone-500 dark:text-stone-400 max-w-md mx-auto">
                    Registrá tu primer levantamiento a la izquierda (o completá una sesión en Modo Entrenamiento) para ver tus récords personales y gráficos de progresión.
                  </p>
                </div>
              ) : (
                <>
                  {/* Inspected Exercise Chart Card */}
                  {activeInspected && (
                    <div className="p-5 rounded-3xl theme-card border border-stone-200/80 dark:border-white/[0.08] space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {activeInspected.exercise && (
                            <ExerciseMedia
                              imgPath={activeInspected.exercise.img}
                              gifPath={activeInspected.exercise.gif}
                              alt={activeInspected.exercise.nameEs}
                              animate={false}
                              size="sm"
                              className="w-12 h-12 shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold uppercase tracking-wider theme-accent-text">
                              Evolución de carga
                            </p>
                            <h3 className="font-display font-bold text-base sm:text-lg text-stone-900 dark:text-white truncate">
                              {activeInspected.exercise?.nameEs || activeInspected.exerciseId}
                            </h3>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 text-right">
                          <div>
                            <p className="text-[10px] uppercase text-stone-400 font-bold">PR Máximo</p>
                            <p className="font-display font-bold text-lg theme-accent-text tabular-nums">
                              {activeInspected.maxWeight} kg
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase text-stone-400 font-bold">1RM Est.</p>
                            <p className="font-display font-bold text-lg text-stone-900 dark:text-white tabular-nums">
                              {activeInspected.best1RM} kg
                            </p>
                          </div>
                        </div>
                      </div>

                      <ProgressionChart
                        unit=" kg"
                        points={activeInspected.entries.slice(-10).map((e) => ({
                          label: e.date.slice(5),
                          value: e.weightKg,
                        }))}
                      />

                      {/* Detailed entries table for inspected exercise */}
                      <div className="space-y-1.5 pt-2 border-t border-stone-100 dark:border-white/[0.06]">
                        {[...activeInspected.entries].reverse().map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-stone-50 dark:bg-white/[0.03] text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-bold text-stone-900 dark:text-white tabular-nums">
                                {item.weightKg}{' '}
                                {item.weightUnit === 'ladrillos'
                                  ? item.weightKg === 1
                                    ? 'ladrillo'
                                    : 'ladrillos'
                                  : 'kg'}
                              </span>{' '}
                              <span className="text-stone-500 dark:text-stone-400 tabular-nums">
                                · {item.sets}×{item.reps} reps
                                {item.rpe ? ` · RPE ${item.rpe}` : ''}
                              </span>
                              {item.notes && (
                                <p className="text-[11px] text-stone-400 truncate mt-0.5">
                                  {item.notes}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[11px] font-semibold text-stone-400 tabular-nums">
                                {item.date}
                              </span>
                              <button
                                type="button"
                                onClick={() => onDeleteWeightEntry(item.id)}
                                title="Eliminar registro"
                                className="p-1.5 rounded-lg text-stone-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* All PR Cards */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                      Tus récords por ejercicio (tocá para ver gráfico)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {exercisePRs.map((pr) => {
                        const selected = activeInspected?.exerciseId === pr.exerciseId;
                        return (
                          <button
                            key={pr.exerciseId}
                            type="button"
                            onClick={() => {
                              setInspectedExId(pr.exerciseId);
                              setSelectedExId(pr.exerciseId);
                            }}
                            className={`p-3.5 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${
                              selected
                                ? 'bg-white dark:bg-[#211A16] theme-accent-border shadow-md shadow-orange-500/10'
                                : 'theme-card border-stone-200/80 dark:border-white/[0.07] hover:border-stone-300 dark:hover:border-white/20'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-sm text-stone-900 dark:text-white truncate">
                                {pr.exercise?.nameEs || pr.exerciseId}
                              </p>
                              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 tabular-nums">
                                Último: {pr.latest.weightKg} kg × {pr.latest.reps} ({pr.entries.length}{' '}
                                {pr.entries.length === 1 ? 'reg.' : 'regs.'})
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="font-display font-bold text-base theme-accent-text tabular-nums">
                                {pr.maxWeight} kg
                              </p>
                              {pr.delta !== 0 && (
                                <span
                                  className={`text-[10px] font-bold tabular-nums ${
                                    pr.delta > 0 ? 'text-emerald-500' : 'text-rose-400'
                                  }`}
                                >
                                  {pr.delta > 0 ? `+${pr.delta}` : pr.delta} kg
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: BODY WEIGHT */}
      {subTab === 'body' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleBodyWeightSubmit}
            className="lg:col-span-4 p-5 rounded-3xl theme-card border border-stone-200/80 dark:border-white/[0.08] space-y-4"
          >
            <h2 className="font-display font-bold text-lg text-stone-900 dark:text-white flex items-center gap-2">
              <Scale className="w-5 h-5 text-sky-400" />
              Registrar peso corporal
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-500 dark:text-stone-400 mb-1">
                  Peso (kg)
                </label>
                <input
                  type="number"
                  min={20}
                  max={300}
                  step={0.1}
                  required
                  value={bwKg}
                  onChange={(e) => setBwKg(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-100 dark:bg-white/[0.06] border border-stone-200 dark:border-white/10 text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-500 dark:text-stone-400 mb-1">
                  Fecha
                </label>
                <input
                  type="date"
                  value={bwDate}
                  onChange={(e) => setBwDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-100 dark:bg-white/[0.06] border border-stone-200 dark:border-white/10 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
            </div>

            <input
              type="text"
              value={bwNotes}
              onChange={(e) => setBwNotes(e.target.value)}
              placeholder="Nota opcional (ej: en ayunas)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-stone-100 dark:bg-white/[0.06] border border-stone-200 dark:border-white/10 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
            />

            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-sky-400 hover:bg-sky-300 text-stone-950 font-bold text-sm cursor-pointer"
            >
              Guardar peso corporal
            </button>
          </form>

          <div className="lg:col-span-8 p-5 rounded-3xl theme-card border border-stone-200/80 dark:border-white/[0.08] space-y-4">
            {sortedBodyWeight.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <Scale className="w-8 h-8 text-stone-400 mx-auto" />
                <p className="font-bold text-stone-900 dark:text-white">
                  Aún no registraste tu peso corporal
                </p>
                <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400">
                  Anotalo una o dos veces por semana para ver tu curva de progreso.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-stone-400">Peso actual</p>
                    <p className="font-display font-bold text-2xl text-stone-900 dark:text-white tabular-nums">
                      {sortedBodyWeight[sortedBodyWeight.length - 1].weightKg} kg
                    </p>
                  </div>
                  {sortedBodyWeight.length > 1 && (
                    <div className="text-right">
                      <p className="text-xs font-semibold text-stone-400">Variación total</p>
                      {(() => {
                        const diff =
                          Math.round(
                            (sortedBodyWeight[sortedBodyWeight.length - 1].weightKg -
                              sortedBodyWeight[0].weightKg) *
                              10
                          ) / 10;
                        return (
                          <p className="font-display font-bold text-lg text-sky-400 tabular-nums">
                            {diff > 0 ? `+${diff}` : diff} kg
                          </p>
                        );
                      })()}
                    </div>
                  )}
                </div>

                <ProgressionChart
                  unit=" kg"
                  accent="#38bdf8"
                  points={sortedBodyWeight.slice(-12).map((b) => ({
                    label: b.date.slice(5),
                    value: b.weightKg,
                  }))}
                />

                <div className="space-y-1.5 pt-2 border-t border-stone-100 dark:border-white/[0.06]">
                  {[...sortedBodyWeight].reverse().map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-stone-50 dark:bg-white/[0.03] text-xs"
                    >
                      <div>
                        <span className="font-bold text-stone-900 dark:text-white tabular-nums">
                          {b.weightKg} kg
                        </span>
                        {b.notes && <span className="text-stone-400"> · {b.notes}</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-stone-400 tabular-nums">{b.date}</span>
                        <button
                          type="button"
                          onClick={() => onDeleteBodyWeight(b.id)}
                          className="p-1 text-stone-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 3: WORKOUT SESSIONS HISTORY */}
      {subTab === 'sessions' && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl theme-card border border-stone-200/80 dark:border-white/[0.08]">
              <Trophy className="w-4 h-4 text-orange-500 mb-1" />
              <p className="text-xs text-stone-400">Sesiones</p>
              <p className="font-display font-bold text-xl tabular-nums">{history.length}</p>
            </div>
            <div className="p-4 rounded-2xl theme-card border border-stone-200/80 dark:border-white/[0.08]">
              <Flame className="w-4 h-4 text-amber-400 mb-1" />
              <p className="text-xs text-stone-400">Series totales</p>
              <p className="font-display font-bold text-xl tabular-nums">
                {history.reduce((s, l) => s + l.totalSets, 0)}
              </p>
            </div>
            <div className="p-4 rounded-2xl theme-card border border-stone-200/80 dark:border-white/[0.08]">
              <Clock className="w-4 h-4 text-violet-400 mb-1" />
              <p className="text-xs text-stone-400">Minutos</p>
              <p className="font-display font-bold text-xl tabular-nums">
                {Math.round(history.reduce((s, l) => s + l.durationSec, 0) / 60)}
              </p>
            </div>
          </div>

          {history.length === 0 ? (
            <div className="p-10 rounded-3xl theme-card border border-stone-200/80 dark:border-white/[0.08] text-center space-y-2">
              <History className="w-8 h-8 text-stone-400 mx-auto" />
              <p className="font-bold text-stone-900 dark:text-white">
                Todavía no completaste sesiones desde Entrenar
              </p>
              <p className="text-sm text-stone-500 dark:text-stone-400">
                Cuando finalices un entrenamiento, se guardará automáticamente acá y también sus pesos en la pestaña &quot;Pesos y PRs&quot;.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {history.map((log) => (
                <div
                  key={log.id}
                  className="p-4 sm:p-5 rounded-2xl theme-card border border-stone-200/80 dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-stone-400">
                      {new Date(log.date).toLocaleDateString('es-AR', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                    <h3 className="font-display font-bold text-base sm:text-lg text-stone-900 dark:text-white">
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

                  <div className="flex items-center justify-between sm:justify-end gap-4 pt-3 sm:pt-0 border-t sm:border-t-0 border-stone-100 dark:border-white/[0.06]">
                    <div className="flex items-center gap-4 text-right">
                      <div>
                        <p className="text-[10px] uppercase text-stone-400 font-semibold">Duración</p>
                        <p className="text-sm font-bold tabular-nums">
                          {formatDuration(log.durationSec)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-stone-400 font-semibold">Series</p>
                        <p className="text-sm font-bold tabular-nums">{log.totalSets}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-stone-400 font-semibold">Volumen</p>
                        <p className="text-sm font-bold tabular-nums theme-accent-text">
                          {log.totalVolumeKg.toLocaleString('es-AR')} kg
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteWorkoutLog(log.id)}
                      className="p-2 rounded-xl text-stone-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 4: FAVORITES */}
      {subTab === 'favorites' && (
        favoriteExercises.length === 0 ? (
          <div className="p-10 rounded-3xl theme-card border border-stone-200/80 dark:border-white/[0.08] text-center space-y-2">
            <Heart className="w-8 h-8 text-stone-400 mx-auto" />
            <p className="font-bold text-stone-900 dark:text-white">
              Todavía no guardaste favoritos
            </p>
            <p className="text-sm text-stone-500 dark:text-stone-400">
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
      )}
    </div>
  );
};
