import React, { useState, useRef } from 'react';
import {
  Plus,
  Play,
  Trash2,
  Copy,
  ChevronUp,
  ChevronDown,
  Sparkles,
  Calendar,
  Download,
  Upload,
  Dumbbell,
  Edit3,
  Check,
  X,
  Eye,
  Activity,
  Wand2,
} from 'lucide-react';
import type {
  DayOfWeek,
  Exercise,
  JointMobilityItem,
  Routine,
  RoutineExercise,
  RoutineMobilityItem,
  SplitRecommendation,
} from '../types';
import { MUSCLE_GROUP_MAP, ROUTINE_COLORS, WEEKDAYS } from '../data/constants';
import { JOINT_META_MAP, JOINT_MOBILITY_ITEMS } from '../data/mobilityData';
import { ExerciseMedia } from './ExerciseMedia';
import { SplitGuidePanel } from './SplitGuidePanel';
import { AddMobilityToRoutineModal } from './AddMobilityToRoutineModal';

interface RoutinesViewProps {
  routines: Routine[];
  exerciseMap: Map<string, Exercise>;
  onCreateRoutine: (name: string, description: string, days: DayOfWeek[], color: string) => void;
  onUpdateRoutine: (updated: Routine) => void;
  onDeleteRoutine: (id: string) => void;
  onDuplicateRoutine: (routine: Routine) => void;
  onApplySplit: (split: SplitRecommendation) => void;
  onImportRoutines: (imported: Routine[]) => void;
  onStartWorkout: (routine: Routine) => void;
  onSelectExercise: (ex: Exercise) => void;
  onGoExplore: () => void;
}

function getTodayDayId(): DayOfWeek {
  const jsDay = new Date().getDay();
  const map: DayOfWeek[] = ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'];
  return map[jsDay];
}

export const RoutinesView: React.FC<RoutinesViewProps> = ({
  routines,
  exerciseMap,
  onCreateRoutine,
  onUpdateRoutine,
  onDeleteRoutine,
  onDuplicateRoutine,
  onApplySplit,
  onImportRoutines,
  onStartWorkout,
  onSelectExercise,
  onGoExplore,
}) => {
  const [subView, setSubView] = useState<'my-routines' | 'recommendations'>('my-routines');
  const [selectedRoutineId, setSelectedRoutineId] = useState<string | null>(
    routines[0]?.id || null
  );
  const [showNewForm, setShowNewForm] = useState(false);
  const [showMobilityPicker, setShowMobilityPicker] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDays, setNewDays] = useState<DayOfWeek[]>(['lun']);
  const [newColor, setNewColor] = useState(ROUTINE_COLORS[0]);
  const [editingHeader, setEditingHeader] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const todayId = getTodayDayId();
  const activeRoutine =
    routines.find((r) => r.id === selectedRoutineId) || routines[0] || null;

  const activeMobilityList = activeRoutine?.mobility || [];
  const mobilityMetaById = new Map<string, JointMobilityItem>(
    JOINT_MOBILITY_ITEMS.map((m) => [m.exerciseId, m])
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateRoutine(newName.trim(), newDesc.trim(), newDays, newColor);
    setNewName('');
    setNewDesc('');
    setNewDays(['lun']);
    setShowNewForm(false);
  };

  const toggleNewDay = (day: DayOfWeek) => {
    setNewDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const toggleRoutineDay = (routine: Routine, day: DayOfWeek) => {
    const days = routine.days.includes(day)
      ? routine.days.filter((d) => d !== day)
      : [...routine.days, day];
    onUpdateRoutine({ ...routine, days });
  };

  // Mobility item operations
  const handleAddMobilityToActive = (item: JointMobilityItem) => {
    if (!activeRoutine) return;
    const current = activeRoutine.mobility || [];
    if (current.some((m) => m.exerciseId === item.exerciseId)) return;
    const next: RoutineMobilityItem = {
      uid: `mob-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      exerciseId: item.exerciseId,
      prescription: item.prescription,
    };
    onUpdateRoutine({ ...activeRoutine, mobility: [...current, next] });
  };

  const handleAutoSuggestMobility = (routine: Routine) => {
    const groups = new Set(
      routine.exercises
        .map((e) => exerciseMap.get(e.exerciseId)?.group)
        .filter((g): g is Exercise['group'] => Boolean(g))
    );
    const current = routine.mobility || [];
    const existingIds = new Set(current.map((m) => m.exerciseId));

    const candidates = JOINT_MOBILITY_ITEMS.filter(
      (item) =>
        item.phase !== 'enfriamiento' &&
        !existingIds.has(item.exerciseId) &&
        (groups.size === 0 || item.idealBefore.some((g) => groups.has(g)))
    );

    // Pick up to 3 distinct joints for a balanced warmup
    const picked: JointMobilityItem[] = [];
    const usedJoints = new Set<string>();
    for (const c of candidates) {
      if (picked.length >= 3) break;
      if (!usedJoints.has(c.joint)) {
        picked.push(c);
        usedJoints.add(c.joint);
      }
    }
    for (const c of candidates) {
      if (picked.length >= 3) break;
      if (!picked.includes(c)) picked.push(c);
    }

    if (picked.length === 0) return;

    const added: RoutineMobilityItem[] = picked.map((p, idx) => ({
      uid: `mob-auto-${Date.now()}-${idx}`,
      exerciseId: p.exerciseId,
      prescription: p.prescription,
    }));

    onUpdateRoutine({
      ...routine,
      mobility: [...current, ...added],
    });
  };

  const updateMobilityItem = (
    routine: Routine,
    uid: string,
    patch: Partial<RoutineMobilityItem>
  ) => {
    onUpdateRoutine({
      ...routine,
      mobility: (routine.mobility || []).map((m) =>
        m.uid === uid ? { ...m, ...patch } : m
      ),
    });
  };

  const removeMobilityItem = (routine: Routine, uid: string) => {
    onUpdateRoutine({
      ...routine,
      mobility: (routine.mobility || []).filter((m) => m.uid !== uid),
    });
  };

  const moveMobility = (routine: Routine, idx: number, dir: -1 | 1) => {
    const list = [...(routine.mobility || [])];
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= list.length) return;
    const [moved] = list.splice(idx, 1);
    list.splice(nextIdx, 0, moved);
    onUpdateRoutine({ ...routine, mobility: list });
  };

  // Exercise item operations
  const updateExerciseItem = (
    routine: Routine,
    uid: string,
    patch: Partial<RoutineExercise>
  ) => {
    onUpdateRoutine({
      ...routine,
      exercises: routine.exercises.map((item) =>
        item.uid === uid ? { ...item, ...patch } : item
      ),
    });
  };

  const removeExerciseItem = (routine: Routine, uid: string) => {
    onUpdateRoutine({
      ...routine,
      exercises: routine.exercises.filter((item) => item.uid !== uid),
    });
  };

  const moveExercise = (routine: Routine, idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= routine.exercises.length) return;
    const copy = [...routine.exercises];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    onUpdateRoutine({ ...routine, exercises: copy });
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(routines, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ll-fit-rutinas-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          onImportRoutines(parsed);
        }
      } catch {
        // ignore malformed file
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const startHeaderEdit = (routine: Routine) => {
    setEditName(routine.name);
    setEditDesc(routine.description);
    setEditingHeader(true);
  };

  const saveHeaderEdit = (routine: Routine) => {
    if (editName.trim()) {
      onUpdateRoutine({
        ...routine,
        name: editName.trim(),
        description: editDesc.trim(),
      });
    }
    setEditingHeader(false);
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-stone-900 dark:text-white">
            Rutinas y Recomendaciones
          </h1>
          <p className="text-sm text-stone-500 dark:text-stone-400 mt-0.5">
            Combiná movilidad articular + ejercicios de fuerza en cada día de tu plan semanal.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-2xl bg-stone-200/80 dark:bg-white/[0.06] self-start">
          <button
            type="button"
            onClick={() => setSubView('my-routines')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
              subView === 'my-routines'
                ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm'
                : 'text-stone-600 dark:text-stone-300'
            }`}
          >
            Mis Rutinas ({routines.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView('recommendations')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
              subView === 'recommendations'
                ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm'
                : 'text-stone-600 dark:text-stone-300'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Recomendaciones
          </button>
        </div>
      </div>

      {subView === 'recommendations' ? (
        <SplitGuidePanel
          onApplySplit={(split) => {
            onApplySplit(split);
            setSubView('my-routines');
          }}
        />
      ) : (
        <>
          {/* Quick Actions Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowNewForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white shadow-md shadow-orange-500/20 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              Nueva rutina
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExport}
                title="Exportar respaldo JSON"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-[#161312] border border-stone-200 dark:border-white/10 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">Exportar</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Importar respaldo JSON"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-[#161312] border border-stone-200 dark:border-white/10 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span className="hidden sm:inline">Importar</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>
          </div>

          {/* New Routine Inline Form */}
          {showNewForm && (
            <form
              onSubmit={handleCreate}
              className="p-5 rounded-3xl bg-white dark:bg-[#161312] border border-orange-500/35 shadow-lg space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-lg text-stone-900 dark:text-white">
                  Crear rutina personalizada
                </h2>
                <button
                  type="button"
                  onClick={() => setShowNewForm(false)}
                  className="p-1.5 rounded-full text-stone-400 hover:bg-stone-100 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Nombre (ej: Pecho y Tríceps)"
                  className="px-3.5 py-2.5 rounded-xl bg-stone-100 dark:bg-white/[0.06] border border-stone-200 dark:border-white/10 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Objetivo o nota opcional"
                  className="px-3.5 py-2.5 rounded-xl bg-stone-100 dark:bg-white/[0.06] border border-stone-200 dark:border-white/10 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                    Días asignados:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {WEEKDAYS.map((d) => {
                      const active = newDays.includes(d.id);
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => toggleNewDay(d.id)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                            active
                              ? 'bg-orange-500 text-white'
                              : 'bg-stone-100 dark:bg-white/[0.06] text-stone-600 dark:text-stone-300'
                          }`}
                        >
                          {d.short}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                    Color identificador:
                  </span>
                  <div className="flex items-center gap-2">
                    {ROUTINE_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewColor(c)}
                        className={`w-6 h-6 rounded-full transition-transform cursor-pointer ${
                          newColor === c
                            ? 'scale-125 ring-2 ring-white ring-offset-2 ring-offset-stone-900'
                            : ''
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewForm(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-white/10 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-orange-500 hover:bg-orange-400 text-white cursor-pointer"
                >
                  Crear rutina
                </button>
              </div>
            </form>
          )}

          {/* Weekly Calendar Strip */}
          <section className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-[#161312] border border-stone-200/80 dark:border-white/[0.08]">
            <div className="flex items-center gap-2 mb-3">
              <Calendar className="w-4 h-4 text-orange-500" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Calendario semanal
              </h2>
            </div>

            <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5">
              {WEEKDAYS.map((day) => {
                const scheduled = routines.filter((r) => r.days.includes(day.id));
                const isToday = day.id === todayId;
                return (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => {
                      if (scheduled[0]) setSelectedRoutineId(scheduled[0].id);
                    }}
                    className={`flex flex-col items-center justify-between p-2 sm:p-3 rounded-2xl border text-center transition-all min-h-[76px] sm:min-h-[88px] cursor-pointer ${
                      isToday
                        ? 'border-orange-500 bg-orange-500/10'
                        : 'border-stone-200/80 dark:border-white/[0.07] bg-stone-50/70 dark:bg-white/[0.02] hover:border-stone-300 dark:hover:border-white/20'
                    }`}
                  >
                    <span
                      className={`text-[11px] sm:text-xs font-bold ${
                        isToday
                          ? 'text-orange-600 dark:text-orange-400'
                          : 'text-stone-500 dark:text-stone-400'
                      }`}
                    >
                      {day.short}
                    </span>

                    {scheduled.length > 0 ? (
                      <div className="w-full space-y-1 mt-1">
                        <div className="flex justify-center gap-1">
                          {scheduled.map((r) => (
                            <span
                              key={r.id}
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: r.color }}
                            />
                          ))}
                        </div>
                        <p className="hidden sm:block text-[10px] font-semibold text-stone-700 dark:text-stone-200 truncate">
                          {scheduled[0].name.split('·')[0].trim()}
                        </p>
                      </div>
                    ) : (
                      <span className="text-[10px] text-stone-400 dark:text-stone-500">
                        <span className="sm:hidden">Desc.</span>
                        <span className="hidden sm:inline">Descanso</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Split Layout: Routines List + Selected Routine Editor */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Routines List */}
            <div className="lg:col-span-4 space-y-2.5">
              {routines.length === 0 ? (
                <div className="p-6 rounded-3xl bg-white dark:bg-[#161312] border border-stone-200 dark:border-white/[0.08] text-center space-y-3">
                  <Dumbbell className="w-8 h-8 text-stone-400 mx-auto" />
                  <p className="text-sm font-semibold text-stone-700 dark:text-stone-200">
                    Todavía no tenés rutinas creadas
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubView('recommendations')}
                    className="px-4 py-2 rounded-xl bg-orange-500 text-white font-bold text-xs cursor-pointer"
                  >
                    Ver rutinas recomendadas
                  </button>
                </div>
              ) : (
                routines.map((routine) => {
                  const selected = activeRoutine?.id === routine.id;
                  const totalSets = routine.exercises.reduce((sum, e) => sum + e.sets, 0);
                  const mobCount = routine.mobility?.length || 0;
                  return (
                    <div
                      key={routine.id}
                      onClick={() => {
                        setSelectedRoutineId(routine.id);
                        setEditingHeader(false);
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          setSelectedRoutineId(routine.id);
                          setEditingHeader(false);
                        }
                      }}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                        selected
                          ? 'bg-white dark:bg-[#1F1A17] border-orange-500 shadow-md shadow-orange-500/10'
                          : 'bg-white dark:bg-[#161312] border-stone-200/80 dark:border-white/[0.07] hover:border-stone-300 dark:hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className="w-3 h-3 rounded-full mt-1 shrink-0"
                            style={{ backgroundColor: routine.color }}
                          />
                          <div className="min-w-0">
                            <h3 className="font-bold text-sm text-stone-900 dark:text-white leading-snug">
                              {routine.name}
                            </h3>
                            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                              {mobCount > 0 ? `${mobCount} movilidad · ` : ''}
                              {routine.exercises.length} ejercicios · {totalSets} series
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onStartWorkout(routine);
                          }}
                          disabled={routine.exercises.length === 0 && mobCount === 0}
                          title="Entrenar esta rutina"
                          className="w-8 h-8 rounded-xl bg-orange-500 hover:bg-orange-400 disabled:opacity-40 text-white flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                        </button>
                      </div>

                      {routine.days.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-3">
                          {routine.days.map((d) => (
                            <span
                              key={d}
                              className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-stone-100 dark:bg-white/[0.07] text-stone-600 dark:text-stone-300"
                            >
                              {d}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Right: Active Routine Editor */}
            <div className="lg:col-span-8">
              {activeRoutine ? (
                <div className="rounded-3xl bg-white dark:bg-[#161312] border border-stone-200/80 dark:border-white/[0.08] overflow-hidden shadow-sm">
                  {/* Editor Header */}
                  <div className="p-5 border-b border-stone-200/80 dark:border-white/[0.08] space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      {editingHeader ? (
                        <div className="flex-1 space-y-2">
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-stone-100 dark:bg-white/[0.07] border border-orange-500 text-sm font-bold text-stone-900 dark:text-white focus:outline-none"
                          />
                          <input
                            type="text"
                            value={editDesc}
                            onChange={(e) => setEditDesc(e.target.value)}
                            placeholder="Descripción breve"
                            className="w-full px-3 py-2 rounded-xl bg-stone-100 dark:bg-white/[0.07] border border-stone-200 dark:border-white/10 text-xs text-stone-700 dark:text-stone-200 focus:outline-none"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => saveHeaderEdit(activeRoutine)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-orange-500 text-white font-bold text-xs cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Guardar
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingHeader(false)}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-stone-500 hover:bg-stone-100 dark:hover:bg-white/10 cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: activeRoutine.color }}
                            />
                            <h2 className="font-display font-bold text-lg sm:text-xl text-stone-900 dark:text-white leading-snug">
                              {activeRoutine.name}
                            </h2>
                            <button
                              type="button"
                              onClick={() => startHeaderEdit(activeRoutine)}
                              title="Editar nombre"
                              className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-white/10 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {activeRoutine.description && (
                            <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-1">
                              {activeRoutine.description}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onStartWorkout(activeRoutine)}
                          disabled={
                            activeRoutine.exercises.length === 0 &&
                            activeMobilityList.length === 0
                          }
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 disabled:opacity-40 text-white font-bold text-xs sm:text-sm shadow-md shadow-orange-500/20 cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          Entrenar ahora
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicateRoutine(activeRoutine)}
                          title="Duplicar rutina"
                          className="p-2.5 rounded-xl bg-stone-100 dark:bg-white/[0.06] text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-white/10 cursor-pointer"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRoutine(activeRoutine.id)}
                          title="Eliminar rutina"
                          className="p-2.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Day Toggle Pills */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold text-stone-500 dark:text-stone-400 mr-1">
                        Días:
                      </span>
                      {WEEKDAYS.map((day) => {
                        const active = activeRoutine.days.includes(day.id);
                        return (
                          <button
                            key={day.id}
                            type="button"
                            onClick={() => toggleRoutineDay(activeRoutine, day.id)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'bg-orange-500 text-white'
                                : 'bg-stone-100 dark:bg-white/[0.06] text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                            }`}
                          >
                            {day.short}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* SECTION 1: JOINT MOBILITY / WARMUP */}
                  <div className="p-4 sm:p-5 bg-teal-500/[0.04] dark:bg-teal-500/[0.04] border-b border-stone-200/80 dark:border-white/[0.08] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                          <Activity className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-display font-bold text-sm text-stone-900 dark:text-white">
                            1. Movilidad Articular y Entrada en Calor ({activeMobilityList.length})
                          </h3>
                          <p className="text-[11px] text-stone-500 dark:text-stone-400">
                            Prepará tus articulaciones antes de cargar peso.
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleAutoSuggestMobility(activeRoutine)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 text-teal-700 dark:text-teal-300 text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Wand2 className="w-3.5 h-3.5" />
                          Sugerir para esta rutina
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowMobilityPicker(true)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-stone-950 text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                          Movimiento articular
                        </button>
                      </div>
                    </div>

                    {activeMobilityList.length === 0 ? (
                      <div className="p-3.5 rounded-2xl border border-dashed border-teal-500/30 text-center text-xs text-stone-500 dark:text-stone-400">
                        Sin movimientos articulares todavía. Tocá{' '}
                        <strong className="text-teal-600 dark:text-teal-400">
                          &ldquo;+ Movimiento articular&rdquo;
                        </strong>{' '}
                        o usá{' '}
                        <strong className="text-teal-600 dark:text-teal-400">
                          &ldquo;Sugerir para esta rutina&rdquo;
                        </strong>
                        .
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {activeMobilityList.map((mItem, idx) => {
                          const ex = exerciseMap.get(mItem.exerciseId);
                          if (!ex) return null;
                          const mobMeta = mobilityMetaById.get(mItem.exerciseId);
                          const jointMeta = mobMeta ? JOINT_META_MAP[mobMeta.joint] : null;
                          const displayTitle = mobMeta?.titleEs || ex.nameEs;

                          return (
                            <div
                              key={mItem.uid}
                              className="p-3 rounded-2xl bg-white dark:bg-[#1B1715] border border-teal-500/25 flex flex-col sm:flex-row sm:items-center gap-3"
                            >
                              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                                <div className="flex flex-col gap-0.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => moveMobility(activeRoutine, idx, -1)}
                                    disabled={idx === 0}
                                    className="p-0.5 text-stone-400 hover:text-stone-900 dark:hover:text-white disabled:opacity-25 cursor-pointer"
                                  >
                                    <ChevronUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => moveMobility(activeRoutine, idx, 1)}
                                    disabled={idx === activeMobilityList.length - 1}
                                    className="p-0.5 text-stone-400 hover:text-stone-900 dark:hover:text-white disabled:opacity-25 cursor-pointer"
                                  >
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => onSelectExercise({ ...ex, nameEs: displayTitle })}
                                  className="shrink-0"
                                >
                                  <ExerciseMedia
                                    imgPath={ex.img}
                                    gifPath={ex.gif}
                                    alt={displayTitle}
                                    animate={false}
                                    size="sm"
                                    className="w-12 h-12"
                                  />
                                </button>

                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 mb-0.5">
                                    {jointMeta && (
                                      <span
                                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${jointMeta.badgeClass}`}
                                      >
                                        {jointMeta.shortLabel}
                                      </span>
                                    )}
                                    <span className="text-[10px] font-bold uppercase text-teal-600 dark:text-teal-400">
                                      Movilidad
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onSelectExercise({ ...ex, nameEs: displayTitle })
                                    }
                                    className="text-left font-bold text-xs sm:text-sm text-stone-900 dark:text-white hover:text-teal-500 transition-colors line-clamp-1 cursor-pointer"
                                  >
                                    {displayTitle}
                                  </button>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <input
                                  type="text"
                                  value={mItem.prescription}
                                  onChange={(e) =>
                                    updateMobilityItem(activeRoutine, mItem.uid, {
                                      prescription: e.target.value,
                                    })
                                  }
                                  aria-label="Prescripción de movilidad"
                                  className="flex-1 sm:w-40 px-2.5 py-1.5 rounded-lg bg-stone-50 dark:bg-[#120F0E] border border-stone-200 dark:border-white/10 text-xs font-semibold text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-1 focus:ring-teal-400"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    onSelectExercise({ ...ex, nameEs: displayTitle })
                                  }
                                  title="Ver GIF"
                                  className="p-1.5 rounded-lg text-stone-400 hover:text-teal-500 cursor-pointer"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeMobilityItem(activeRoutine, mItem.uid)}
                                  title="Quitar movimiento"
                                  className="p-1.5 rounded-lg text-stone-400 hover:text-rose-500 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* SECTION 2: MAIN STRENGTH EXERCISES */}
                  <div className="p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-orange-500/15 text-orange-600 dark:text-orange-400 flex items-center justify-center">
                          <Dumbbell className="w-4 h-4" />
                        </div>
                        <h3 className="font-display font-bold text-sm text-stone-900 dark:text-white">
                          2. Ejercicios Principales ({activeRoutine.exercises.length})
                        </h3>
                      </div>
                    </div>

                    {activeRoutine.exercises.length === 0 ? (
                      <div className="py-8 text-center space-y-3">
                        <p className="text-sm font-semibold text-stone-600 dark:text-stone-300">
                          Esta rutina aún no tiene ejercicios principales
                        </p>
                        <button
                          type="button"
                          onClick={onGoExplore}
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-orange-500 text-white font-bold text-xs cursor-pointer"
                        >
                          <Plus className="w-4 h-4 stroke-[2.5]" />
                          Explorar ejercicios para agregar
                        </button>
                      </div>
                    ) : (
                      activeRoutine.exercises.map((item, idx) => {
                        const ex = exerciseMap.get(item.exerciseId);
                        if (!ex) return null;
                        const groupMeta = MUSCLE_GROUP_MAP[ex.group];
                        return (
                          <div
                            key={item.uid}
                            className="p-3.5 rounded-2xl bg-stone-50 dark:bg-white/[0.03] border border-stone-200/80 dark:border-white/[0.06] flex flex-col gap-3"
                          >
                            <div className="flex items-center gap-3">
                              <div className="flex flex-col gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => moveExercise(activeRoutine, idx, -1)}
                                  disabled={idx === 0}
                                  aria-label="Subir ejercicio"
                                  className="p-1 rounded-md text-stone-400 hover:text-stone-900 dark:hover:text-white disabled:opacity-25 cursor-pointer"
                                >
                                  <ChevronUp className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveExercise(activeRoutine, idx, 1)}
                                  disabled={idx === activeRoutine.exercises.length - 1}
                                  aria-label="Bajar ejercicio"
                                  className="p-1 rounded-md text-stone-400 hover:text-stone-900 dark:hover:text-white disabled:opacity-25 cursor-pointer"
                                >
                                  <ChevronDown className="w-4 h-4" />
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => onSelectExercise(ex)}
                                className="shrink-0 focus:outline-none"
                              >
                                <ExerciseMedia
                                  imgPath={ex.img}
                                  gifPath={ex.gif}
                                  alt={ex.nameEs}
                                  animate={false}
                                  size="sm"
                                  className="w-14 h-14"
                                />
                              </button>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 mb-0.5">
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${groupMeta.badgeClass}`}
                                  >
                                    {groupMeta.shortLabel}
                                  </span>
                                  <span className="text-[11px] text-stone-400 truncate">
                                    {ex.equipmentEs}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onSelectExercise(ex)}
                                  className="text-left font-bold text-sm text-stone-900 dark:text-white hover:text-orange-500 transition-colors line-clamp-1 cursor-pointer"
                                >
                                  {ex.nameEs}
                                </button>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => onSelectExercise(ex)}
                                  title="Ver GIF e instrucciones"
                                  className="p-2 rounded-xl text-stone-500 hover:text-orange-500 hover:bg-stone-200/70 dark:hover:bg-white/10 cursor-pointer"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeExerciseItem(activeRoutine, item.uid)}
                                  title="Quitar ejercicio"
                                  className="p-2 rounded-xl text-stone-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-4 gap-2 pt-2 border-t border-stone-200/60 dark:border-white/[0.06]">
                              <label className="block">
                                <span className="block text-[10px] font-semibold uppercase text-stone-400 mb-1">
                                  Series
                                </span>
                                <input
                                  type="number"
                                  min={1}
                                  max={20}
                                  value={item.sets}
                                  onChange={(e) =>
                                    updateExerciseItem(activeRoutine, item.uid, {
                                      sets: Math.max(1, Number(e.target.value)),
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#100D0C] border border-stone-200 dark:border-white/10 text-xs sm:text-sm font-bold tabular-nums focus:outline-none focus:ring-1 focus:ring-orange-500"
                                />
                              </label>

                              <label className="block">
                                <span className="block text-[10px] font-semibold uppercase text-stone-400 mb-1">
                                  Reps
                                </span>
                                <input
                                  type="text"
                                  value={item.reps}
                                  onChange={(e) =>
                                    updateExerciseItem(activeRoutine, item.uid, {
                                      reps: e.target.value,
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#100D0C] border border-stone-200 dark:border-white/10 text-xs sm:text-sm font-bold tabular-nums focus:outline-none focus:ring-1 focus:ring-orange-500"
                                />
                              </label>

                              <label className="block">
                                <span className="block text-[10px] font-semibold uppercase text-stone-400 mb-1">
                                  Peso (kg)
                                </span>
                                <input
                                  type="number"
                                  min={0}
                                  step={2.5}
                                  value={item.weightKg}
                                  onChange={(e) =>
                                    updateExerciseItem(activeRoutine, item.uid, {
                                      weightKg: Math.max(0, Number(e.target.value)),
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#100D0C] border border-stone-200 dark:border-white/10 text-xs sm:text-sm font-bold tabular-nums focus:outline-none focus:ring-1 focus:ring-orange-500"
                                />
                              </label>

                              <label className="block">
                                <span className="block text-[10px] font-semibold uppercase text-stone-400 mb-1">
                                  Desc. (s)
                                </span>
                                <input
                                  type="number"
                                  min={15}
                                  max={300}
                                  step={15}
                                  value={item.restSec}
                                  onChange={(e) =>
                                    updateExerciseItem(activeRoutine, item.uid, {
                                      restSec: Math.max(15, Number(e.target.value)),
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#100D0C] border border-stone-200 dark:border-white/10 text-xs sm:text-sm font-bold tabular-nums focus:outline-none focus:ring-1 focus:ring-orange-500"
                                />
                              </label>
                            </div>
                          </div>
                        );
                      })
                    )}

                    {activeRoutine.exercises.length > 0 && (
                      <button
                        type="button"
                        onClick={onGoExplore}
                        className="w-full py-3 rounded-2xl border border-dashed border-stone-300 dark:border-white/15 hover:border-orange-500 text-xs sm:text-sm font-semibold text-stone-500 dark:text-stone-400 hover:text-orange-500 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Agregar más ejercicios desde el catálogo
                      </button>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </>
      )}

      {/* Mobility Picker Modal */}
      {activeRoutine && (
        <AddMobilityToRoutineModal
          isOpen={showMobilityPicker}
          routineName={activeRoutine.name}
          existingIds={new Set(activeMobilityList.map((m) => m.exerciseId))}
          exerciseMap={exerciseMap}
          onClose={() => setShowMobilityPicker(false)}
          onAddMobility={handleAddMobilityToActive}
        />
      )}
    </div>
  );
};
