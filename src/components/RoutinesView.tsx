import React, { useState, useRef, useEffect } from 'react';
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
  Zap,
  Shuffle,
  FileText,
  BookmarkCheck,
} from 'lucide-react';
import type {
  DayOfWeek,
  Exercise,
  JointMobilityItem,
  Routine,
  RoutineExercise,
  RoutineMobilityItem,
  SpecificMuscleGroupId,
  SplitRecommendation,
  WeightUnit,
} from '../types';
import { MUSCLE_GROUPS, MUSCLE_GROUP_MAP, ROUTINE_COLORS, WEEKDAYS } from '../data/constants';
import {
  getMobilityForMuscleGroups,
  JOINT_META_MAP,
  JOINT_MOBILITY_ITEMS,
} from '../data/mobilityData';
import { formatRoutineAsText, interleaveRoutineExercises } from '../utils/routineUtils';
import { ExerciseMedia } from './ExerciseMedia';
import { SplitGuidePanel } from './SplitGuidePanel';
import { AddMobilityToRoutineModal } from './AddMobilityToRoutineModal';

interface RoutinesViewProps {
  routines: Routine[];
  selectedRoutineId: string | null;
  onSelectRoutineId: (id: string | null) => void;
  exerciseMap: Map<string, Exercise>;
  onCreateRoutine: (payload: {
    name: string;
    description: string;
    days: DayOfWeek[];
    color: string;
    isTemporary: boolean;
    targetGroups: SpecificMuscleGroupId[];
    openPickerAfter?: boolean;
  }) => void;
  onUpdateRoutine: (updated: Routine) => void;
  onDeleteRoutine: (id: string) => void;
  onDuplicateRoutine: (routine: Routine) => void;
  onApplySplit: (split: SplitRecommendation) => void;
  onImportRoutines: (imported: Routine[]) => void;
  onStartWorkout: (routine: Routine) => void;
  onSelectExercise: (ex: Exercise) => void;
  onPickExercisesForRoutine: (routineId: string) => void;
}

function getTodayDayId(): DayOfWeek {
  const jsDay = new Date().getDay();
  const map: DayOfWeek[] = ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'];
  return map[jsDay];
}

const SELECTABLE_MUSCLES = MUSCLE_GROUPS.filter(
  (g): g is typeof g & { id: SpecificMuscleGroupId } => g.id !== 'all'
);

export const RoutinesView: React.FC<RoutinesViewProps> = ({
  routines,
  selectedRoutineId,
  onSelectRoutineId,
  exerciseMap,
  onCreateRoutine,
  onUpdateRoutine,
  onDeleteRoutine,
  onDuplicateRoutine,
  onApplySplit,
  onImportRoutines,
  onStartWorkout,
  onSelectExercise,
  onPickExercisesForRoutine,
}) => {
  const [subView, setSubView] = useState<'my-routines' | 'recommendations'>('my-routines');
  const [showNewForm, setShowNewForm] = useState(false);
  const [isCreatingTemp, setIsCreatingTemp] = useState(false);
  const [showMobilityPicker, setShowMobilityPicker] = useState(false);
  const [showTextExport, setShowTextExport] = useState(false);
  const [exportIncludeMob, setExportIncludeMob] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDays, setNewDays] = useState<DayOfWeek[]>(['lun']);
  const [newGroups, setNewGroups] = useState<SpecificMuscleGroupId[]>(['pecho', 'triceps']);
  const [newColor, setNewColor] = useState(ROUTINE_COLORS[0]);

  const [editingHeader, setEditingHeader] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const todayId = getTodayDayId();
  const todayRoutines = routines.filter((r) => !r.isTemporary && r.days.includes(todayId));
  const activeRoutine =
    routines.find((r) => r.id === selectedRoutineId) || routines[0] || null;

  useEffect(() => {
    if (!selectedRoutineId && routines[0]) {
      onSelectRoutineId(routines[0].id);
    }
  }, [selectedRoutineId, routines, onSelectRoutineId]);

  const activeMobilityList = activeRoutine?.mobility || [];
  const mobilityMetaById = new Map<string, JointMobilityItem>(
    JOINT_MOBILITY_ITEMS.map((m) => [m.exerciseId, m])
  );

  const openCreator = (temporary: boolean) => {
    setIsCreatingTemp(temporary);
    setNewName(temporary ? 'Entrenamiento Libre de Hoy' : '');
    setNewDesc('');
    setNewDays(temporary ? [] : [todayId]);
    setNewGroups(temporary ? ['biceps', 'hombros'] : ['pecho', 'triceps']);
    setShowNewForm(true);
  };

  const handleCreate = (e: React.FormEvent, openPickerAfter = false) => {
    e.preventDefault();
    const fallbackName =
      newGroups.length > 0
        ? `${isCreatingTemp ? 'Temporal · ' : ''}${newGroups
            .map((g) => MUSCLE_GROUP_MAP[g].shortLabel)
            .join(' + ')}`
        : isCreatingTemp
        ? 'Rutina Temporal'
        : 'Mi Rutina';

    onCreateRoutine({
      name: newName.trim() || fallbackName,
      description: newDesc.trim(),
      days: isCreatingTemp ? [] : newDays,
      color: newColor,
      isTemporary: isCreatingTemp,
      targetGroups: newGroups,
      openPickerAfter,
    });

    setNewName('');
    setNewDesc('');
    setShowNewForm(false);
  };

  const toggleNewDay = (day: DayOfWeek) => {
    setNewDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const toggleNewGroup = (group: SpecificMuscleGroupId) => {
    setNewGroups((prev) =>
      prev.includes(group) ? prev.filter((g) => g !== group) : [...prev, group]
    );
  };

  const toggleRoutineDay = (routine: Routine, day: DayOfWeek) => {
    const days = routine.days.includes(day)
      ? routine.days.filter((d) => d !== day)
      : [...routine.days, day];
    onUpdateRoutine({ ...routine, days, isTemporary: false });
  };

  const toggleRoutineTargetGroup = (routine: Routine, group: SpecificMuscleGroupId) => {
    const current = routine.targetGroups || [];
    const nextGroups = current.includes(group)
      ? current.filter((g) => g !== group)
      : [...current, group];
    onUpdateRoutine({ ...routine, targetGroups: nextGroups });
  };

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
    // Prefer declared targetGroups, otherwise derive from exercises in routine
    const derivedGroups = Array.from(
      new Set(
        routine.exercises
          .map((e) => exerciseMap.get(e.exerciseId)?.group)
          .filter((g): g is SpecificMuscleGroupId => Boolean(g))
      )
    );
    const groups: SpecificMuscleGroupId[] =
      routine.targetGroups && routine.targetGroups.length > 0
        ? routine.targetGroups
        : derivedGroups.length > 0
        ? derivedGroups
        : ['hombros', 'espalda', 'piernas'];

    const current = routine.mobility || [];
    const existingIds = new Set(current.map((m) => m.exerciseId));
    const picked = getMobilityForMuscleGroups(groups, existingIds);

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
    const remaining = routine.exercises.filter((item) => item.uid !== uid);
    onUpdateRoutine({
      ...routine,
      exercises:
        routine.autoInterleave !== false
          ? interleaveRoutineExercises(remaining, exerciseMap)
          : remaining,
    });
  };

  const moveExercise = (routine: Routine, idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= routine.exercises.length) return;
    const copy = [...routine.exercises];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    // Manual reorder disables auto-interleave unless re-enabled
    onUpdateRoutine({ ...routine, exercises: copy, autoInterleave: false });
  };

  const handleInterleaveNow = (routine: Routine) => {
    onUpdateRoutine({
      ...routine,
      autoInterleave: true,
      exercises: interleaveRoutineExercises(routine.exercises, exerciseMap),
    });
  };

  const handleExportJson = () => {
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

  const exportedText = activeRoutine
    ? formatRoutineAsText(activeRoutine, exerciseMap, {
        includeHeader: exportIncludeMob,
        includeMobility: exportIncludeMob,
      })
    : '';

  const copyExportedText = async () => {
    if (!exportedText) return;
    try {
      await navigator.clipboard.writeText(exportedText);
      setCopiedText(true);
      window.setTimeout(() => setCopiedText(false), 2000);
    } catch {
      // fallback
    }
  };

  const downloadExportedTxt = () => {
    if (!activeRoutine || !exportedText) return;
    const blob = new Blob([exportedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeRoutine.name.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Detect how many distinct primary muscle groups activeRoutine exercises cover
  const activeDistinctGroups = activeRoutine
    ? new Set(
        activeRoutine.exercises
          .map((e) => exerciseMap.get(e.exerciseId)?.group)
          .filter(Boolean)
      ).size
    : 0;

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl theme-text">
            Mis Rutinas
          </h1>
          <p className="text-sm theme-muted mt-0.5">
            Organizá tu semana, creá rutinas temporales al vuelo y combiná movilidad + fuerza.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-2xl theme-soft border self-start">
          <button
            type="button"
            onClick={() => setSubView('my-routines')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
              subView === 'my-routines' ? 'theme-accent-btn shadow-sm' : 'theme-muted'
            }`}
          >
            Mis Rutinas ({routines.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView('recommendations')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
              subView === 'recommendations' ? 'theme-accent-btn shadow-sm' : 'theme-muted'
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
          {/* Today's Quick Hero / Action Strip */}
          {todayRoutines.length > 0 && !showNewForm && (
            <div className="p-4 sm:p-5 rounded-3xl theme-hero border border-white/10 text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-bold">
                  <Calendar className="w-3 h-3" />
                  Toca entrenar hoy
                </span>
                <h2 className="font-display font-bold text-lg sm:text-xl truncate">
                  {todayRoutines[0].name}
                </h2>
                <p className="text-xs text-white/75">
                  {(todayRoutines[0].mobility?.length || 0)} movilidad ·{' '}
                  {todayRoutines[0].exercises.length} ejercicios
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onStartWorkout(todayRoutines[0])}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl theme-accent-btn font-bold text-xs sm:text-sm shadow-lg cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Empezar hoy
                </button>
                <button
                  type="button"
                  onClick={() => openCreator(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-white font-bold text-xs sm:text-sm cursor-pointer"
                >
                  <Zap className="w-4 h-4" />
                  Hacer algo distinto hoy
                </button>
              </div>
            </div>
          )}

          {/* Quick Actions Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openCreator(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold theme-accent-btn shadow-md transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                Nueva rutina
              </button>

              <button
                type="button"
                onClick={() => openCreator(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-amber-500/15 hover:bg-amber-500/25 text-amber-600 dark:text-amber-300 border border-amber-500/35 transition-all cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                Rutina temporal
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                title="Respaldo JSON de todas tus rutinas"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl theme-card border text-xs font-semibold theme-muted hover:opacity-85 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">Backup JSON</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Importar respaldo JSON"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl theme-card border text-xs font-semibold theme-muted hover:opacity-85 cursor-pointer"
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

          {/* Create Routine / Temporary Routine Form */}
          {showNewForm && (
            <form
              onSubmit={(e) => handleCreate(e, true)}
              className="p-5 rounded-3xl theme-card border-2 theme-accent-border shadow-xl space-y-5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {isCreatingTemp ? (
                    <Zap className="w-5 h-5 text-amber-400" />
                  ) : (
                    <Plus className="w-5 h-5 theme-accent-text" />
                  )}
                  <div>
                    <h2 className="font-display font-bold text-lg theme-text leading-tight">
                      {isCreatingTemp
                        ? 'Crear rutina temporal (sin agendar día)'
                        : 'Crear nueva rutina'}
                    </h2>
                    <p className="text-xs theme-muted">
                      Elegí los músculos: te agregamos automáticamente 1 movilidad articular por cada músculo y filtramos los ejercicios por esas categorías.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewForm(false)}
                  className="p-1.5 rounded-full theme-muted theme-soft cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Type Switcher */}
              <div className="inline-flex p-1 rounded-xl theme-soft border">
                <button
                  type="button"
                  onClick={() => setIsCreatingTemp(false)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    !isCreatingTemp ? 'theme-accent-solid' : 'theme-muted'
                  }`}
                >
                  Rutina Fija (semanal)
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingTemp(true)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    isCreatingTemp
                      ? 'bg-amber-500 text-stone-950'
                      : 'theme-muted'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  Temporal (solo hoy)
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={
                    isCreatingTemp
                      ? 'Ej: Extra de Bíceps y Hombros'
                      : 'Nombre (ej: Pecho y Tríceps)'
                  }
                  className="px-3.5 py-2.5 rounded-xl theme-soft border text-sm theme-text focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                />
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Nota u objetivo opcional"
                  className="px-3.5 py-2.5 rounded-xl theme-soft border text-sm theme-text focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                />
              </div>

              {/* Target Muscle Groups Picker */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider theme-muted">
                    ¿Qué músculos vas a entrenar? ({newGroups.length} seleccionados)
                  </span>
                  <span className="text-[11px] font-semibold text-teal-600 dark:text-teal-400">
                    +{newGroups.length} movilidad articular automática
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SELECTABLE_MUSCLES.map((g) => {
                    const active = newGroups.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => toggleNewGroup(g.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          active
                            ? 'theme-accent-solid border-transparent shadow-xs'
                            : 'theme-soft theme-text hover:opacity-85'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: active ? 'var(--accent-fg)' : g.accent }}
                        />
                        {g.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Days (only for permanent routines) + Color */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                {!isCreatingTemp ? (
                  <div className="space-y-1.5">
                    <span className="text-xs font-semibold theme-muted">Días asignados:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {WEEKDAYS.map((d) => {
                        const active = newDays.includes(d.id);
                        return (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => toggleNewDay(d.id)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                              active ? 'theme-accent-solid' : 'theme-soft theme-muted'
                            }`}
                          >
                            {d.short}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs font-medium text-amber-600 dark:text-amber-300">
                    No se agenda en ningún día del calendario. Podés entrenarla y borrarla o guardarla después.
                  </p>
                )}

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold theme-muted">Color:</span>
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

              <div className="flex flex-wrap justify-end gap-2 pt-2 border-t theme-border">
                <button
                  type="button"
                  onClick={() => setShowNewForm(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold theme-muted theme-soft cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={(e) => handleCreate(e, false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold theme-soft border theme-text cursor-pointer"
                >
                  Crear y quedar aquí
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-bold theme-accent-btn shadow-md cursor-pointer"
                >
                  Crear y elegir ejercicios →
                </button>
              </div>
            </form>
          )}

          {/* Weekly Calendar Strip */}
          <section className="p-4 sm:p-5 rounded-3xl theme-card border">
            <div className="flex items-center gap-2 mb-3">
              <Calendar className="w-4 h-4 theme-accent-text" />
              <h2 className="text-xs font-bold uppercase tracking-wider theme-muted">
                Calendario semanal
              </h2>
            </div>

            <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5">
              {WEEKDAYS.map((day) => {
                const scheduled = routines.filter(
                  (r) => !r.isTemporary && r.days.includes(day.id)
                );
                const isToday = day.id === todayId;
                return (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => {
                      if (scheduled[0]) onSelectRoutineId(scheduled[0].id);
                    }}
                    className={`flex flex-col items-center justify-between p-2 sm:p-3 rounded-2xl border text-center transition-all min-h-[76px] sm:min-h-[88px] cursor-pointer ${
                      isToday ? 'theme-accent-soft' : 'theme-soft'
                    }`}
                  >
                    <span
                      className={`text-[11px] sm:text-xs font-bold ${
                        isToday ? 'theme-accent-text' : 'theme-muted'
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
                        <p className="hidden sm:block text-[10px] font-semibold theme-text truncate">
                          {scheduled[0].name.split('·')[0].trim()}
                        </p>
                      </div>
                    ) : (
                      <span className="text-[10px] theme-muted opacity-75">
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
                <div className="p-6 rounded-3xl theme-card border text-center space-y-3">
                  <Dumbbell className="w-8 h-8 theme-muted mx-auto" />
                  <p className="text-sm font-semibold theme-text">
                    Todavía no tenés rutinas creadas
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubView('recommendations')}
                    className="px-4 py-2 rounded-xl theme-accent-btn font-bold text-xs cursor-pointer"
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
                        onSelectRoutineId(routine.id);
                        setEditingHeader(false);
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          onSelectRoutineId(routine.id);
                          setEditingHeader(false);
                        }
                      }}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                        selected
                          ? 'theme-card theme-accent-border ring-1 ring-[var(--accent)]/40 shadow-md'
                          : 'theme-card hover:opacity-95'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className="w-3 h-3 rounded-full mt-1 shrink-0"
                            style={{ backgroundColor: routine.color }}
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h3 className="font-bold text-sm theme-text leading-snug">
                                {routine.name}
                              </h3>
                              {routine.isTemporary && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-600 dark:text-amber-300">
                                  <Zap className="w-2.5 h-2.5" />
                                  Temporal
                                </span>
                              )}
                            </div>
                            <p className="text-xs theme-muted mt-0.5">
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
                          className="w-8 h-8 rounded-xl theme-accent-btn disabled:opacity-40 flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                        </button>
                      </div>

                      {routine.days.length > 0 && !routine.isTemporary && (
                        <div className="flex flex-wrap gap-1 mt-3">
                          {routine.days.map((d) => (
                            <span
                              key={d}
                              className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase theme-soft theme-muted"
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
                <div className="rounded-3xl theme-card border overflow-hidden shadow-sm">
                  {/* Editor Header */}
                  <div className="p-5 border-b theme-border space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      {editingHeader ? (
                        <div className="flex-1 space-y-2">
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl theme-soft border theme-accent-border text-sm font-bold theme-text focus:outline-none"
                          />
                          <input
                            type="text"
                            value={editDesc}
                            onChange={(e) => setEditDesc(e.target.value)}
                            placeholder="Descripción breve"
                            className="w-full px-3 py-2 rounded-xl theme-soft border text-xs theme-text focus:outline-none"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => saveHeaderEdit(activeRoutine)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg theme-accent-solid font-bold text-xs cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Guardar
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingHeader(false)}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold theme-muted theme-soft cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: activeRoutine.color }}
                            />
                            <h2 className="font-display font-bold text-lg sm:text-xl theme-text leading-snug">
                              {activeRoutine.name}
                            </h2>
                            {activeRoutine.isTemporary && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-600 dark:text-amber-300">
                                <Zap className="w-3 h-3" />
                                Temporal
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => startHeaderEdit(activeRoutine)}
                              title="Editar nombre"
                              className="p-1.5 rounded-lg theme-muted hover:opacity-80 theme-soft cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {activeRoutine.description && (
                            <p className="text-xs sm:text-sm theme-muted mt-1">
                              {activeRoutine.description}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onStartWorkout(activeRoutine)}
                          disabled={
                            activeRoutine.exercises.length === 0 &&
                            activeMobilityList.length === 0
                          }
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl theme-accent-btn disabled:opacity-40 font-bold text-xs sm:text-sm shadow-md cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          Entrenar ahora
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowTextExport(true)}
                          disabled={activeRoutine.exercises.length === 0}
                          title="Exportar rutina como texto"
                          className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl theme-soft border theme-text disabled:opacity-40 text-xs font-bold hover:opacity-85 cursor-pointer"
                        >
                          <FileText className="w-4 h-4 theme-accent-text" />
                          <span>Texto</span>
                        </button>

                        {activeRoutine.isTemporary && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateRoutine({ ...activeRoutine, isTemporary: false })
                            }
                            title="Guardar como rutina fija"
                            className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-300 text-xs font-bold cursor-pointer"
                          >
                            <BookmarkCheck className="w-4 h-4" />
                            <span>Hacer fija</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onDuplicateRoutine(activeRoutine)}
                          title="Duplicar rutina"
                          className="p-2.5 rounded-xl theme-soft theme-muted hover:opacity-85 cursor-pointer"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRoutine(activeRoutine.id)}
                          title="Eliminar rutina"
                          className="p-2.5 rounded-xl bg-rose-500/12 text-rose-500 hover:bg-rose-500/20 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Target Muscle Groups for this Routine */}
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider theme-muted">
                        Músculos de esta rutina (filtra al agregar ejercicios):
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {SELECTABLE_MUSCLES.map((g) => {
                          const active = (activeRoutine.targetGroups || []).includes(g.id);
                          return (
                            <button
                              key={g.id}
                              type="button"
                              onClick={() => toggleRoutineTargetGroup(activeRoutine, g.id)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                                active
                                  ? 'theme-accent-solid border-transparent'
                                  : 'theme-soft theme-muted hover:opacity-85'
                              }`}
                            >
                              {g.shortLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Day Toggle Pills (optional for temporary routines) */}
                    {!activeRoutine.isTemporary && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-semibold theme-muted mr-1">Días:</span>
                        {WEEKDAYS.map((day) => {
                          const active = activeRoutine.days.includes(day.id);
                          return (
                            <button
                              key={day.id}
                              type="button"
                              onClick={() => toggleRoutineDay(activeRoutine, day.id)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                active ? 'theme-accent-solid' : 'theme-soft theme-muted'
                              }`}
                            >
                              {day.short}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* SECTION 1: JOINT MOBILITY / WARMUP */}
                  <div className="p-4 sm:p-5 bg-teal-500/[0.05] border-b theme-border space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                          <Activity className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-display font-bold text-sm theme-text">
                            1. Movilidad Articular ({activeMobilityList.length})
                          </h3>
                          <p className="text-[11px] theme-muted">
                            1 movimiento articular por cada músculo seleccionado.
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
                          Auto-sugerir
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowMobilityPicker(true)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-stone-950 text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                          Movilidad
                        </button>
                      </div>
                    </div>

                    {activeMobilityList.length === 0 ? (
                      <div className="p-3.5 rounded-2xl border border-dashed border-teal-500/30 text-center text-xs theme-muted">
                        Sin movimientos articulares todavía. Tocá{' '}
                        <strong className="text-teal-600 dark:text-teal-400">+ Movilidad</strong> o{' '}
                        <strong className="text-teal-600 dark:text-teal-400">Auto-sugerir</strong>.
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
                              className="p-3 rounded-2xl theme-card border border-teal-500/25 flex flex-col sm:flex-row sm:items-center gap-3"
                            >
                              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                                <div className="flex flex-col gap-0.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => moveMobility(activeRoutine, idx, -1)}
                                    disabled={idx === 0}
                                    className="p-0.5 theme-muted disabled:opacity-25 cursor-pointer"
                                  >
                                    <ChevronUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => moveMobility(activeRoutine, idx, 1)}
                                    disabled={idx === activeMobilityList.length - 1}
                                    className="p-0.5 theme-muted disabled:opacity-25 cursor-pointer"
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
                                    animate={true}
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
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onSelectExercise({ ...ex, nameEs: displayTitle })
                                    }
                                    className="text-left font-bold text-xs sm:text-sm theme-text hover:text-teal-500 transition-colors line-clamp-1 cursor-pointer"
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
                                  className="flex-1 sm:w-44 px-2.5 py-1.5 rounded-lg theme-soft border text-xs font-semibold theme-text focus:outline-none focus:ring-1 focus:ring-teal-400"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    onSelectExercise({ ...ex, nameEs: displayTitle })
                                  }
                                  title="Ver GIF"
                                  className="p-1.5 rounded-lg theme-muted hover:text-teal-500 cursor-pointer"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeMobilityItem(activeRoutine, mItem.uid)}
                                  title="Quitar movimiento"
                                  className="p-1.5 rounded-lg theme-muted hover:text-rose-500 cursor-pointer"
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
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg theme-accent-soft border flex items-center justify-center">
                          <Dumbbell className="w-4 h-4 theme-accent-text" />
                        </div>
                        <div>
                          <h3 className="font-display font-bold text-sm theme-text">
                            2. Ejercicios Principales ({activeRoutine.exercises.length})
                          </h3>
                          {activeDistinctGroups > 1 && (
                            <p className="text-[11px] theme-accent-text font-semibold">
                              Intercalados automáticamente entre {activeDistinctGroups} grupos musculares
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {activeDistinctGroups > 1 && (
                          <button
                            type="button"
                            onClick={() => handleInterleaveNow(activeRoutine)}
                            title="Intercalar ejercicios uno y uno por grupo muscular"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl theme-soft border text-xs font-bold theme-text hover:opacity-85 cursor-pointer"
                          >
                            <Shuffle className="w-3.5 h-3.5 theme-accent-text" />
                            Intercalar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onPickExercisesForRoutine(activeRoutine.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl theme-accent-btn text-xs font-bold cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                          Agregar ejercicios
                        </button>
                      </div>
                    </div>

                    {activeRoutine.exercises.length === 0 ? (
                      <div className="py-8 text-center space-y-3">
                        <p className="text-sm font-semibold theme-muted">
                          Esta rutina aún no tiene ejercicios principales
                        </p>
                        <button
                          type="button"
                          onClick={() => onPickExercisesForRoutine(activeRoutine.id)}
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl theme-accent-btn font-bold text-xs cursor-pointer"
                        >
                          <Plus className="w-4 h-4 stroke-[2.5]" />
                          Explorar ejercicios para agregar a esta rutina
                        </button>
                      </div>
                    ) : (
                      activeRoutine.exercises.map((item, idx) => {
                        const ex = exerciseMap.get(item.exerciseId);
                        if (!ex) return null;
                        const groupMeta = MUSCLE_GROUP_MAP[ex.group];
                        const unit: WeightUnit = item.weightUnit || 'kg';

                        return (
                          <div
                            key={item.uid}
                            className="p-3.5 rounded-2xl theme-soft border flex flex-col gap-3"
                          >
                            <div className="flex items-center gap-3">
                              <div className="flex flex-col gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => moveExercise(activeRoutine, idx, -1)}
                                  disabled={idx === 0}
                                  aria-label="Subir ejercicio"
                                  className="p-1 rounded-md theme-muted disabled:opacity-25 cursor-pointer"
                                >
                                  <ChevronUp className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveExercise(activeRoutine, idx, 1)}
                                  disabled={idx === activeRoutine.exercises.length - 1}
                                  aria-label="Bajar ejercicio"
                                  className="p-1 rounded-md theme-muted disabled:opacity-25 cursor-pointer"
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
                                  animate={true}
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
                                  <span className="text-[11px] theme-muted truncate">
                                    {ex.equipmentEs}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onSelectExercise(ex)}
                                  className="text-left font-bold text-sm theme-text hover:text-[var(--accent-text)] transition-colors line-clamp-1 cursor-pointer"
                                >
                                  {ex.nameEs}
                                </button>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => onSelectExercise(ex)}
                                  title="Ver GIF e instrucciones"
                                  className="p-2 rounded-xl theme-muted hover:text-[var(--accent-text)] cursor-pointer"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeExerciseItem(activeRoutine, item.uid)}
                                  title="Quitar ejercicio"
                                  className="p-2 rounded-xl theme-muted hover:text-rose-500 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {/* Series, Reps, Weight + Unit (kg / ladrillos), Optional Rest */}
                            <div className="grid grid-cols-2 sm:grid-cols-12 gap-2 pt-2 border-t theme-border">
                              <label className="sm:col-span-2 block">
                                <span className="block text-[10px] font-semibold uppercase theme-muted mb-1">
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
                                  className="w-full px-2.5 py-1.5 rounded-lg theme-card border text-xs sm:text-sm font-bold tabular-nums focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                                />
                              </label>

                              <label className="sm:col-span-2 block">
                                <span className="block text-[10px] font-semibold uppercase theme-muted mb-1">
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
                                  className="w-full px-2.5 py-1.5 rounded-lg theme-card border text-xs sm:text-sm font-bold tabular-nums focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                                />
                              </label>

                              <div className="col-span-2 sm:col-span-5">
                                <span className="block text-[10px] font-semibold uppercase theme-muted mb-1">
                                  Carga ({unit === 'ladrillos' ? 'Ladrillos' : 'kg'})
                                </span>
                                <div className="flex gap-1.5">
                                  <input
                                    type="number"
                                    min={0}
                                    step={unit === 'ladrillos' ? 1 : 2.5}
                                    value={item.weightKg}
                                    onChange={(e) =>
                                      updateExerciseItem(activeRoutine, item.uid, {
                                        weightKg: Math.max(0, Number(e.target.value)),
                                      })
                                    }
                                    className="w-full min-w-0 px-2.5 py-1.5 rounded-lg theme-card border text-xs sm:text-sm font-bold tabular-nums focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                                  />
                                  <div className="grid grid-cols-2 p-0.5 rounded-lg theme-card border shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateExerciseItem(activeRoutine, item.uid, {
                                          weightUnit: 'kg',
                                        })
                                      }
                                      className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                                        unit === 'kg' ? 'theme-accent-solid' : 'theme-muted'
                                      }`}
                                    >
                                      kg
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateExerciseItem(activeRoutine, item.uid, {
                                          weightUnit: 'ladrillos',
                                        })
                                      }
                                      className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                                        unit === 'ladrillos'
                                          ? 'theme-accent-solid'
                                          : 'theme-muted'
                                      }`}
                                    >
                                      Ladr.
                                    </button>
                                  </div>
                                </div>
                              </div>

                              <label className="col-span-2 sm:col-span-3 block">
                                <span className="block text-[10px] font-semibold uppercase theme-muted mb-1">
                                  Desc. (0=opc.)
                                </span>
                                <input
                                  type="number"
                                  min={0}
                                  max={300}
                                  step={15}
                                  value={item.restSec}
                                  onChange={(e) =>
                                    updateExerciseItem(activeRoutine, item.uid, {
                                      restSec: Math.max(0, Number(e.target.value)),
                                    })
                                  }
                                  placeholder="0"
                                  className="w-full px-2.5 py-1.5 rounded-lg theme-card border text-xs sm:text-sm font-bold tabular-nums focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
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
                        onClick={() => onPickExercisesForRoutine(activeRoutine.id)}
                        className="w-full py-3 rounded-2xl border border-dashed theme-border hover:border-[var(--accent)] text-xs sm:text-sm font-semibold theme-muted hover:text-[var(--accent-text)] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Explorar ejercicios para agregar a esta rutina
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

      {/* Text Export Modal */}
      {showTextExport && activeRoutine && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowTextExport(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full sm:max-w-lg theme-card border rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b theme-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 theme-accent-text" />
                <h3 className="font-display font-bold text-lg theme-text">
                  Exportar rutina en texto
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTextExport(false)}
                className="w-8 h-8 rounded-full theme-soft flex items-center justify-center theme-muted cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <label className="inline-flex items-center gap-2 text-xs font-semibold theme-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={exportIncludeMob}
                  onChange={(e) => setExportIncludeMob(e.target.checked)}
                  className="rounded accent-[var(--accent)]"
                />
                Incluir título y movilidad articular
              </label>

              <textarea
                readOnly
                rows={5}
                value={exportedText}
                className="w-full p-3.5 rounded-2xl theme-soft border text-xs sm:text-sm leading-relaxed theme-text focus:outline-none select-all"
              />

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={copyExportedText}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl theme-accent-btn font-bold text-xs sm:text-sm cursor-pointer"
                >
                  {copiedText ? (
                    <>
                      <Check className="w-4 h-4" />
                      ¡Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copiar texto
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={downloadExportedTxt}
                  className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl theme-soft border theme-text font-bold text-xs sm:text-sm cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Descargar .txt
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
