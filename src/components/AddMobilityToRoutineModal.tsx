import React, { useMemo, useState } from 'react';
import { X, Plus, Check, Activity, Search } from 'lucide-react';
import type { Exercise, JointId, JointMobilityItem } from '../types';
import { JOINT_CATEGORIES, JOINT_META_MAP, JOINT_MOBILITY_ITEMS } from '../data/mobilityData';
import { ExerciseMedia } from './ExerciseMedia';

interface AddMobilityToRoutineModalProps {
  isOpen: boolean;
  routineName: string;
  existingIds: Set<string>;
  exerciseMap: Map<string, Exercise>;
  onClose: () => void;
  onAddMobility: (item: JointMobilityItem) => void;
}

export const AddMobilityToRoutineModal: React.FC<AddMobilityToRoutineModalProps> = ({
  isOpen,
  routineName,
  existingIds,
  exerciseMap,
  onClose,
  onAddMobility,
}) => {
  const [selectedJoint, setSelectedJoint] = useState<JointId>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    return JOINT_MOBILITY_ITEMS.filter((item) => {
      if (selectedJoint !== 'all' && item.joint !== selectedJoint) return false;
      if (q) {
        const hay = `${item.titleEs} ${item.benefit} ${item.musclesServed.join(' ')}`
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [selectedJoint, query]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[90vh] bg-white dark:bg-[#161312] border border-stone-200 dark:border-white/10 rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-200/80 dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              <Activity className="w-3.5 h-3.5" />
              Movilidad Articular
            </div>
            <h3 className="font-display font-bold text-lg text-stone-900 dark:text-white truncate">
              Agregar a &ldquo;{routineName}&rdquo;
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-stone-500 hover:bg-stone-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Joint Filters */}
        <div className="px-5 py-3 border-b border-stone-200/70 dark:border-white/[0.06] space-y-2.5 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar hombros, muñecas, caderas, tobillos..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-stone-100 dark:bg-white/[0.06] border border-stone-200 dark:border-white/10 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {JOINT_CATEGORIES.map((j) => {
              const active = selectedJoint === j.id;
              return (
                <button
                  key={j.id}
                  type="button"
                  onClick={() => setSelectedJoint(j.id)}
                  className={`shrink-0 px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-teal-500 text-stone-950'
                      : 'bg-stone-100 dark:bg-white/[0.06] text-stone-600 dark:text-stone-300'
                  }`}
                >
                  {j.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* List */}
        <div className="p-4 overflow-y-auto space-y-2.5 flex-1">
          {filtered.map((item) => {
            const ex = exerciseMap.get(item.exerciseId);
            if (!ex) return null;
            const added = existingIds.has(item.exerciseId);
            const jointMeta = JOINT_META_MAP[item.joint];

            return (
              <div
                key={item.exerciseId}
                className="p-3 rounded-2xl bg-stone-50 dark:bg-white/[0.03] border border-stone-200/80 dark:border-white/[0.07] flex items-center gap-3"
              >
                <ExerciseMedia
                  imgPath={ex.img}
                  gifPath={ex.gif}
                  alt={item.titleEs}
                  animate={true}
                  size="sm"
                  className="w-16 h-16 shrink-0"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${jointMeta.badgeClass}`}
                    >
                      {jointMeta.shortLabel}
                    </span>
                    <span className="text-[11px] font-semibold text-teal-600 dark:text-teal-400">
                      {item.prescription}
                    </span>
                  </div>
                  <p className="font-bold text-sm text-stone-900 dark:text-white leading-snug">
                    {item.titleEs}
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 line-clamp-1 mt-0.5">
                    {item.musclesServed.join(' · ')}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onAddMobility(item)}
                  className={`shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    added
                      ? 'bg-teal-500/15 text-teal-600 dark:text-teal-300 border border-teal-500/30'
                      : 'bg-teal-500 hover:bg-teal-400 text-stone-950'
                  }`}
                >
                  {added ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Agregado
                    </>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                      Sumar
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        <div className="px-5 py-3 border-t border-stone-200/80 dark:border-white/[0.08] flex justify-end shrink-0 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-stone-900 dark:bg-white text-white dark:text-stone-950 font-bold text-xs cursor-pointer"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
};
