import React, { useState } from 'react';
import {
  Sparkles,
  CheckCircle2,
  Calendar,
  Activity,
  ArrowRight,
  Target,
} from 'lucide-react';
import { SPLIT_RECOMMENDATIONS } from '../data/splitRecommendations';
import type { SplitRecommendation } from '../types';

interface SplitGuidePanelProps {
  onApplySplit: (split: SplitRecommendation) => void;
}

export const SplitGuidePanel: React.FC<SplitGuidePanelProps> = ({ onApplySplit }) => {
  const [daysFilter, setDaysFilter] = useState<'all' | 3 | 4 | 5>('all');

  const filtered = SPLIT_RECOMMENDATIONS.filter((s) =>
    daysFilter === 'all' ? true : s.daysPerWeek === daysFilter
  );

  return (
    <div className="space-y-5">
      {/* Intro card */}
      <div className="p-5 rounded-3xl bg-gradient-to-br from-[#1D1410] via-[#16110F] to-[#21130A] border border-white/10 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-400">
            <Sparkles className="w-4 h-4" />
            Guía práctica de organización semanal
          </div>
          <h2 className="font-display font-bold text-xl sm:text-2xl">
            ¿Qué músculos entrenar cada día?
          </h2>
          <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
            Elegí según cuántos días podés ir al gimnasio. Todas las divisiones respetan los tiempos de recuperación muscular (48–72 h) y podés aplicarlas con 1 toque a tus rutinas.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-white/10 p-1 rounded-2xl self-start shrink-0">
          {(['all', 3, 4, 5] as const).map((d) => (
            <button
              key={String(d)}
              type="button"
              onClick={() => setDaysFilter(d)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                daysFilter === d
                  ? 'bg-orange-500 text-white'
                  : 'text-stone-200 hover:bg-white/10'
              }`}
            >
              {d === 'all' ? 'Todos' : `${d} días`}
            </button>
          ))}
        </div>
      </div>

      {/* Split Cards */}
      <div className="space-y-5">
        {filtered.map((split) => (
          <article
            key={split.id}
            className="rounded-3xl bg-white dark:bg-[#161312] border border-stone-200/80 dark:border-white/[0.08] overflow-hidden shadow-sm"
          >
            {/* Header */}
            <div className="p-5 border-b border-stone-200/80 dark:border-white/[0.08] flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-2 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-orange-500/15 text-orange-700 dark:text-orange-300 border border-orange-500/30">
                    {split.tag}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-stone-100 dark:bg-white/[0.07] text-stone-700 dark:text-stone-200">
                    {split.daysPerWeek} días / semana
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-500/10 text-sky-700 dark:text-sky-300">
                    {split.level}
                  </span>
                </div>

                <h3 className="font-display font-bold text-xl text-stone-900 dark:text-white">
                  {split.name}
                </h3>
                <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  {split.summary}
                </p>
                <p className="text-xs font-semibold text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-orange-500 dark:text-orange-400 shrink-0" />
                  Objetivo principal: <span className="text-stone-800 dark:text-stone-200">{split.goal}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => onApplySplit(split)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white font-bold text-xs sm:text-sm shadow-md shadow-orange-500/20 shrink-0 whitespace-nowrap cursor-pointer"
              >
                <span>Aplicar a mis rutinas</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Day-by-Day Weekly Distribution */}
            <div className="p-5 space-y-5">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 flex items-center gap-1.5 mb-3">
                  <Calendar className="w-3.5 h-3.5 text-orange-500 dark:text-orange-400" />
                  Distribución recomendada día por día
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5">
                  {split.schedule.map((item) => (
                    <div
                      key={item.day}
                      className={`p-3 rounded-2xl border flex flex-col gap-1.5 ${
                        item.isRest
                          ? 'bg-stone-50/70 dark:bg-white/[0.02] border-dashed border-stone-200 dark:border-white/[0.08] opacity-75'
                          : 'bg-stone-50 dark:bg-[#1D1815] border-stone-200/90 dark:border-white/[0.1]'
                      }`}
                    >
                      <div className="flex items-center justify-between lg:flex-col lg:items-start gap-1">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                            item.isRest
                              ? 'bg-stone-200/70 dark:bg-white/[0.06] text-stone-500 dark:text-stone-400'
                              : 'bg-orange-500 text-white'
                          }`}
                        >
                          {item.day}
                        </span>
                        <span className="font-bold text-xs text-stone-900 dark:text-white leading-tight">
                          {item.label}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1 mt-0.5">
                        {item.muscles.map((m) => (
                          <span
                            key={m}
                            className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                              item.isRest
                                ? 'text-stone-400'
                                : 'bg-white dark:bg-white/[0.07] text-stone-700 dark:text-stone-200 border border-stone-200/70 dark:border-white/[0.06]'
                            }`}
                          >
                            {m}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Why it works + Warmup tip */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 p-4 rounded-2xl bg-stone-50 dark:bg-white/[0.03] border border-stone-200/70 dark:border-white/[0.06] space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Por qué funciona esta combinación
                  </p>
                  <ul className="space-y-1.5">
                    {split.whyItWorks.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm text-stone-700 dark:text-stone-200">
                        <CheckCircle2 className="w-4 h-4 text-orange-500 dark:text-orange-400 shrink-0 mt-0.5" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="lg:col-span-5 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-1.5 flex flex-col justify-center">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5" />
                    Movilidad articular sugerida
                  </p>
                  <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-200 leading-relaxed">
                    {split.warmupTip}
                  </p>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
