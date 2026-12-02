import React from 'react';

interface MuscleMapSvgProps {
  target: string;
  secondary: string[];
}

type ZoneKey =
  | 'chest'
  | 'abs'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'quads'
  | 'calves'
  | 'lats'
  | 'upper_back'
  | 'traps'
  | 'lower_back'
  | 'glutes'
  | 'hamstrings';

function normalizeToZones(muscle: string): ZoneKey[] {
  const m = muscle.toLowerCase();
  const zones: ZoneKey[] = [];
  if (m.includes('pectoral') || m.includes('chest') || m.includes('serratus')) zones.push('chest');
  if (m.includes('abs') || m.includes('abdom') || m.includes('oblique') || m.includes('core') || m.includes('hip flexor')) zones.push('abs');
  if (m.includes('delt') || m.includes('shoulder') || m.includes('rotator')) zones.push('shoulders');
  if (m.includes('bicep') || m.includes('brachial')) zones.push('biceps');
  if (m.includes('tricep')) zones.push('triceps');
  if (m.includes('forearm') || m.includes('wrist') || m.includes('grip')) zones.push('forearms');
  if (m.includes('quad') || m.includes('adductor') || m.includes('thigh')) zones.push('quads');
  if (m.includes('calv') || m.includes('soleus') || m.includes('gastroc') || m.includes('shin')) zones.push('calves');
  if (m.includes('lat')) zones.push('lats');
  if (m.includes('upper back') || m.includes('rhomboid')) zones.push('upper_back');
  if (m.includes('trap') || m.includes('neck') || m.includes('levator')) zones.push('traps');
  if (m.includes('spine') || m.includes('lower back') || m.includes('erector')) zones.push('lower_back');
  if (m.includes('glute') || m.includes('abductor')) zones.push('glutes');
  if (m.includes('hamstring')) zones.push('hamstrings');
  if (m.includes('cardio')) zones.push('quads', 'calves', 'abs');
  return zones;
}

export const MuscleMapSvg: React.FC<MuscleMapSvgProps> = ({ target, secondary }) => {
  const primaryZones = new Set<ZoneKey>(normalizeToZones(target));
  const secondaryZones = new Set<ZoneKey>();
  secondary.forEach((s) => {
    normalizeToZones(s).forEach((z) => {
      if (!primaryZones.has(z)) secondaryZones.add(z);
    });
  });

  const fillFor = (zone: ZoneKey) => {
    if (primaryZones.has(zone)) return 'var(--accent)';
    if (secondaryZones.has(zone)) return '#14b8a6';
    return 'currentColor';
  };

  const opacityFor = (zone: ZoneKey) => {
    if (primaryZones.has(zone)) return 0.95;
    if (secondaryZones.has(zone)) return 0.72;
    return 0.16;
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center justify-center gap-5 text-slate-500 dark:text-slate-400">
        {/* FRONT SILHOUETTE */}
        <div className="flex flex-col items-center gap-1">
          <svg viewBox="0 0 110 210" className="w-20 h-36 sm:w-22 sm:h-40" aria-label="Vista frontal">
            {/* Head & Neck */}
            <circle cx="55" cy="18" r="11" fill="currentColor" opacity="0.2" />
            <rect x="49" y="28" width="12" height="9" rx="3" fill={fillFor('traps')} opacity={opacityFor('traps')} />
            {/* Shoulders */}
            <ellipse cx="30" cy="46" rx="9" ry="8" fill={fillFor('shoulders')} opacity={opacityFor('shoulders')} />
            <ellipse cx="80" cy="46" rx="9" ry="8" fill={fillFor('shoulders')} opacity={opacityFor('shoulders')} />
            {/* Chest */}
            <path d="M36 42 Q55 39 74 42 L72 64 Q55 68 38 64 Z" fill={fillFor('chest')} opacity={opacityFor('chest')} />
            {/* Abs / Core */}
            <rect x="41" y="67" width="28" height="36" rx="6" fill={fillFor('abs')} opacity={opacityFor('abs')} />
            {/* Biceps */}
            <rect x="20" y="54" width="11" height="27" rx="5" fill={fillFor('biceps')} opacity={opacityFor('biceps')} />
            <rect x="79" y="54" width="11" height="27" rx="5" fill={fillFor('biceps')} opacity={opacityFor('biceps')} />
            {/* Forearms */}
            <rect x="17" y="83" width="10" height="28" rx="4" fill={fillFor('forearms')} opacity={opacityFor('forearms')} />
            <rect x="83" y="83" width="10" height="28" rx="4" fill={fillFor('forearms')} opacity={opacityFor('forearms')} />
            {/* Quads */}
            <rect x="37" y="106" width="16" height="44" rx="7" fill={fillFor('quads')} opacity={opacityFor('quads')} />
            <rect x="57" y="106" width="16" height="44" rx="7" fill={fillFor('quads')} opacity={opacityFor('quads')} />
            {/* Calves Front */}
            <rect x="39" y="154" width="12" height="40" rx="5" fill={fillFor('calves')} opacity={opacityFor('calves')} />
            <rect x="59" y="154" width="12" height="40" rx="5" fill={fillFor('calves')} opacity={opacityFor('calves')} />
          </svg>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Frontal</span>
        </div>

        {/* BACK SILHOUETTE */}
        <div className="flex flex-col items-center gap-1">
          <svg viewBox="0 0 110 210" className="w-20 h-36 sm:w-22 sm:h-40" aria-label="Vista posterior">
            {/* Head */}
            <circle cx="55" cy="18" r="11" fill="currentColor" opacity="0.2" />
            {/* Traps */}
            <path d="M44 30 L66 30 L74 44 L36 44 Z" fill={fillFor('traps')} opacity={opacityFor('traps')} />
            {/* Rear Shoulders */}
            <ellipse cx="30" cy="46" rx="9" ry="8" fill={fillFor('shoulders')} opacity={opacityFor('shoulders')} />
            <ellipse cx="80" cy="46" rx="9" ry="8" fill={fillFor('shoulders')} opacity={opacityFor('shoulders')} />
            {/* Upper Back */}
            <rect x="38" y="45" width="34" height="18" rx="5" fill={fillFor('upper_back')} opacity={opacityFor('upper_back')} />
            {/* Lats */}
            <path d="M36 55 L46 60 L44 82 L37 78 Z" fill={fillFor('lats')} opacity={opacityFor('lats')} />
            <path d="M74 55 L64 60 L66 82 L73 78 Z" fill={fillFor('lats')} opacity={opacityFor('lats')} />
            {/* Lower Back */}
            <rect x="44" y="66" width="22" height="28" rx="5" fill={fillFor('lower_back')} opacity={opacityFor('lower_back')} />
            {/* Triceps */}
            <rect x="20" y="54" width="11" height="27" rx="5" fill={fillFor('triceps')} opacity={opacityFor('triceps')} />
            <rect x="79" y="54" width="11" height="27" rx="5" fill={fillFor('triceps')} opacity={opacityFor('triceps')} />
            {/* Forearms */}
            <rect x="17" y="83" width="10" height="28" rx="4" fill={fillFor('forearms')} opacity={opacityFor('forearms')} />
            <rect x="83" y="83" width="10" height="28" rx="4" fill={fillFor('forearms')} opacity={opacityFor('forearms')} />
            {/* Glutes */}
            <rect x="37" y="97" width="17" height="20" rx="8" fill={fillFor('glutes')} opacity={opacityFor('glutes')} />
            <rect x="56" y="97" width="17" height="20" rx="8" fill={fillFor('glutes')} opacity={opacityFor('glutes')} />
            {/* Hamstrings */}
            <rect x="38" y="120" width="15" height="32" rx="6" fill={fillFor('hamstrings')} opacity={opacityFor('hamstrings')} />
            <rect x="57" y="120" width="15" height="32" rx="6" fill={fillFor('hamstrings')} opacity={opacityFor('hamstrings')} />
            {/* Calves */}
            <rect x="39" y="155" width="12" height="39" rx="5" fill={fillFor('calves')} opacity={opacityFor('calves')} />
            <rect x="59" y="155" width="12" height="39" rx="5" fill={fillFor('calves')} opacity={opacityFor('calves')} />
          </svg>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Posterior</span>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-[11px] theme-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
          Principal
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-teal-400" />
          Secundario
        </span>
      </div>
    </div>
  );
};
