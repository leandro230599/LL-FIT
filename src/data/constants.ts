import type { DayOfWeek, MuscleGroupId, Routine } from '../types';

export const MEDIA_CDN_PRIMARY = 'https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main/';
export const MEDIA_CDN_FALLBACK = 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/';

export function getMediaUrls(relativePath: string): { primary: string; fallback: string } {
  const clean = relativePath.replace(/^\/+/, '');
  return {
    primary: `${MEDIA_CDN_PRIMARY}${clean}`,
    fallback: `${MEDIA_CDN_FALLBACK}${clean}`,
  };
}

export interface MuscleGroupMeta {
  id: MuscleGroupId;
  label: string;
  shortLabel: string;
  description: string;
  accent: string;
  badgeClass: string;
}

export const MUSCLE_GROUPS: MuscleGroupMeta[] = [
  {
    id: 'all',
    label: 'Todos',
    shortLabel: 'Todos',
    description: 'Catálogo completo de gimnasio',
    accent: '#f97316',
    badgeClass: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30',
  },
  {
    id: 'pecho',
    label: 'Pecho',
    shortLabel: 'Pecho',
    description: 'Pectoral mayor, superior e inferior',
    accent: '#f43f5e',
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
  },
  {
    id: 'espalda',
    label: 'Espalda',
    shortLabel: 'Espalda',
    description: 'Dorsales, trapecio, espalda alta y lumbares',
    accent: '#3b82f6',
    badgeClass: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30',
  },
  {
    id: 'piernas',
    label: 'Piernas',
    shortLabel: 'Piernas',
    description: 'Cuádriceps, isquiotibiales y aductores',
    accent: '#f59e0b',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  },
  {
    id: 'gluteos',
    label: 'Glúteos',
    shortLabel: 'Glúteos',
    description: 'Glúteo mayor, medio y abductores',
    accent: '#ec4899',
    badgeClass: 'bg-pink-500/15 text-pink-700 dark:text-pink-300 border-pink-500/30',
  },
  {
    id: 'hombros',
    label: 'Hombros',
    shortLabel: 'Hombros',
    description: 'Deltoides anterior, lateral y posterior',
    accent: '#8b5cf6',
    badgeClass: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30',
  },
  {
    id: 'biceps',
    label: 'Bíceps',
    shortLabel: 'Bíceps',
    description: 'Bíceps braquial y braquial anterior',
    accent: '#06b6d4',
    badgeClass: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
  },
  {
    id: 'triceps',
    label: 'Tríceps',
    shortLabel: 'Tríceps',
    description: 'Cabeza larga, lateral y medial',
    accent: '#14b8a6',
    badgeClass: 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30',
  },
  {
    id: 'abdomen',
    label: 'Abdomen y Core',
    shortLabel: 'Abdomen',
    description: 'Recto abdominal, oblicuos y core',
    accent: '#eab308',
    badgeClass: 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-300 border-yellow-500/30',
  },
  {
    id: 'pantorrillas',
    label: 'Pantorrillas',
    shortLabel: 'Gemelos',
    description: 'Gastrocnemio y sóleo',
    accent: '#f97316',
    badgeClass: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30',
  },
  {
    id: 'antebrazos',
    label: 'Antebrazos',
    shortLabel: 'Antebrazos',
    description: 'Flexores, extensores y fuerza de agarre',
    accent: '#6366f1',
    badgeClass: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
  },
  {
    id: 'cardio',
    label: 'Cardio',
    shortLabel: 'Cardio',
    description: 'Resistencia metabólica y cardiovascular',
    accent: '#10b981',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
];

export const MUSCLE_GROUP_MAP: Record<MuscleGroupId, MuscleGroupMeta> = MUSCLE_GROUPS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<MuscleGroupId, MuscleGroupMeta>
);

export const WEEKDAYS: { id: DayOfWeek; label: string; short: string }[] = [
  { id: 'lun', label: 'Lunes', short: 'Lun' },
  { id: 'mar', label: 'Martes', short: 'Mar' },
  { id: 'mie', label: 'Miércoles', short: 'Mié' },
  { id: 'jue', label: 'Jueves', short: 'Jue' },
  { id: 'vie', label: 'Viernes', short: 'Vie' },
  { id: 'sab', label: 'Sábado', short: 'Sáb' },
  { id: 'dom', label: 'Domingo', short: 'Dom' },
];

export const ROUTINE_COLORS = [
  '#f97316',
  '#14b8a6',
  '#f43f5e',
  '#eab308',
  '#8b5cf6',
  '#38bdf8',
];

export const EQUIPMENT_FILTERS = [
  { id: 'all', label: 'Todo equipo' },
  { id: 'barbell', label: 'Barra' },
  { id: 'dumbbell', label: 'Mancuernas' },
  { id: 'cable', label: 'Polea / Cable' },
  { id: 'body weight', label: 'Peso corporal' },
  { id: 'leverage machine', label: 'Máquina guiada' },
  { id: 'smith machine', label: 'Máquina Smith' },
  { id: 'ez barbell', label: 'Barra EZ' },
  { id: 'kettlebell', label: 'Kettlebell' },
  { id: 'band', label: 'Banda elástica' },
];

export interface RoutineTemplate {
  id: string;
  title: string;
  subtitle: string;
  level: string;
  daysPerWeek: number;
  routines: Omit<Routine, 'createdAt'>[];
}

export const STARTER_TEMPLATES: RoutineTemplate[] = [
  {
    id: 'ppl-3',
    title: 'Empuje / Tirón / Pierna (PPL)',
    subtitle: 'La división clásica más equilibrada para hipertrofia y fuerza.',
    level: 'Intermedio',
    daysPerWeek: 3,
    routines: [
      {
        id: 'tpl-ppl-push',
        name: 'Día A · Empuje (Pecho, Hombros, Tríceps)',
        description: 'Enfoque en presses y extensiones de tren superior.',
        days: ['lun'],
        color: '#f97316',
        mobility: [
          { uid: 'mp1', exerciseId: '1167', prescription: '2 × 12 reps fluidas' },
          { uid: 'mp2', exerciseId: '3021', prescription: '2 × 10 reps lentas' },
          { uid: 'mp3', exerciseId: '1428', prescription: '2 × 15 círculos por lado' },
        ],
        exercises: [
          { uid: 'p1', exerciseId: '0025', sets: 4, reps: '8-10', weightKg: 40, restSec: 120 },
          { uid: 'p2', exerciseId: '0047', sets: 3, reps: '10', weightKg: 30, restSec: 90 },
          { uid: 'p3', exerciseId: '0308', sets: 3, reps: '12', weightKg: 10, restSec: 60 },
          { uid: 'p4', exerciseId: '0405', sets: 3, reps: '10', weightKg: 12, restSec: 90 },
          { uid: 'p5', exerciseId: '0334', sets: 4, reps: '12-15', weightKg: 8, restSec: 60 },
          { uid: 'p6', exerciseId: '0241', sets: 3, reps: '12', weightKg: 20, restSec: 60 },
        ],
      },
      {
        id: 'tpl-ppl-pull',
        name: 'Día B · Tirón (Espalda y Bíceps)',
        description: 'Tracciones verticales, horizontales y curl de bíceps.',
        days: ['mie'],
        color: '#14b8a6',
        mobility: [
          { uid: 'mt1', exerciseId: '0688', prescription: '2 × 10 reps controladas' },
          { uid: 'mt2', exerciseId: '2329', prescription: '2 × 10 rotaciones por lado' },
          { uid: 'mt3', exerciseId: '1346', prescription: '2 × 30 seg' },
        ],
        exercises: [
          { uid: 't1', exerciseId: '0652', sets: 4, reps: '6-10', weightKg: 0, restSec: 120 },
          { uid: 't2', exerciseId: '0027', sets: 4, reps: '8-10', weightKg: 40, restSec: 90 },
          { uid: 't3', exerciseId: '0198', sets: 3, reps: '10-12', weightKg: 45, restSec: 90 },
          { uid: 't4', exerciseId: '0861', sets: 3, reps: '12', weightKg: 40, restSec: 75 },
          { uid: 't5', exerciseId: '2292', sets: 3, reps: '15', weightKg: 6, restSec: 60 },
          { uid: 't6', exerciseId: '0447', sets: 3, reps: '10-12', weightKg: 20, restSec: 60 },
          { uid: 't7', exerciseId: '0313', sets: 3, reps: '12', weightKg: 10, restSec: 60 },
        ],
      },
      {
        id: 'tpl-ppl-legs',
        name: 'Día C · Piernas, Glúteos y Abdomen',
        description: 'Trabajo completo de tren inferior y core.',
        days: ['vie'],
        color: '#eab308',
        mobility: [
          { uid: 'ml1', exerciseId: '1604', prescription: '2 × 6 reps por lado' },
          { uid: 'ml2', exerciseId: '1685', prescription: '2 × 8 reps lentas' },
          { uid: 'ml3', exerciseId: '1368', prescription: '2 × 15 círculos por pie' },
        ],
        exercises: [
          { uid: 'l1', exerciseId: '0043', sets: 4, reps: '8', weightKg: 50, restSec: 150 },
          { uid: 'l2', exerciseId: '0085', sets: 4, reps: '10', weightKg: 45, restSec: 120 },
          { uid: 'l3', exerciseId: '1463', sets: 3, reps: '12', weightKg: 80, restSec: 90 },
          { uid: 'l4', exerciseId: '0585', sets: 3, reps: '12-15', weightKg: 35, restSec: 60 },
          { uid: 'l5', exerciseId: '0586', sets: 3, reps: '12', weightKg: 30, restSec: 60 },
          { uid: 'l6', exerciseId: '1372', sets: 4, reps: '15', weightKg: 30, restSec: 60 },
          { uid: 'l7', exerciseId: '0274', sets: 3, reps: '20', weightKg: 0, restSec: 45 },
        ],
      },
    ],
  },
  {
    id: 'fullbody-3',
    title: 'Full Body · Cuerpo Completo',
    subtitle: 'Ideal para arrancar o entrenar 3 veces por semana trabajando todo el cuerpo.',
    level: 'Principiante',
    daysPerWeek: 3,
    routines: [
      {
        id: 'tpl-fb-1',
        name: 'Full Body · Sesión Base',
        description: 'Movimientos multiarticulares esenciales de todo el cuerpo.',
        days: ['lun', 'mie', 'vie'],
        color: '#f97316',
        exercises: [
          { uid: 'fb1', exerciseId: '1760', sets: 3, reps: '12', weightKg: 16, restSec: 90 },
          { uid: 'fb2', exerciseId: '0289', sets: 3, reps: '10-12', weightKg: 14, restSec: 90 },
          { uid: 'fb3', exerciseId: '0198', sets: 3, reps: '10-12', weightKg: 35, restSec: 90 },
          { uid: 'fb4', exerciseId: '0405', sets: 3, reps: '10', weightKg: 10, restSec: 75 },
          { uid: 'fb5', exerciseId: '1409', sets: 3, reps: '12', weightKg: 30, restSec: 75 },
          { uid: 'fb6', exerciseId: '0274', sets: 3, reps: '15', weightKg: 0, restSec: 45 },
        ],
      },
    ],
  },
  {
    id: 'upper-lower-4',
    title: 'Torso / Pierna (4 días)',
    subtitle: 'Frecuencia 2 por grupo muscular para progresión constante.',
    level: 'Intermedio / Avanzado',
    daysPerWeek: 4,
    routines: [
      {
        id: 'tpl-ul-upper',
        name: 'Torso · Fuerza e Hipertrofia',
        description: 'Pecho, espalda, hombros y brazos en una sesión equilibrada.',
        days: ['lun', 'jue'],
        color: '#a855f7',
        exercises: [
          { uid: 'u1', exerciseId: '0025', sets: 4, reps: '6-8', weightKg: 50, restSec: 120 },
          { uid: 'u2', exerciseId: '0027', sets: 4, reps: '8-10', weightKg: 45, restSec: 90 },
          { uid: 'u3', exerciseId: '0405', sets: 3, reps: '10', weightKg: 14, restSec: 90 },
          { uid: 'u4', exerciseId: '0198', sets: 3, reps: '10-12', weightKg: 45, restSec: 75 },
          { uid: 'u5', exerciseId: '0447', sets: 3, reps: '12', weightKg: 20, restSec: 60 },
          { uid: 'u6', exerciseId: '0241', sets: 3, reps: '12', weightKg: 22, restSec: 60 },
        ],
      },
      {
        id: 'tpl-ul-lower',
        name: 'Pierna y Glúteos · Potencia',
        description: 'Cuádriceps, isquiotibiales, glúteos y pantorrillas.',
        days: ['mar', 'vie'],
        color: '#10b981',
        exercises: [
          { uid: 'lo1', exerciseId: '0043', sets: 4, reps: '6-8', weightKg: 60, restSec: 150 },
          { uid: 'lo2', exerciseId: '0032', sets: 3, reps: '6', weightKg: 70, restSec: 150 },
          { uid: 'lo3', exerciseId: '0336', sets: 3, reps: '10', weightKg: 12, restSec: 90 },
          { uid: 'lo4', exerciseId: '1409', sets: 3, reps: '12', weightKg: 50, restSec: 90 },
          { uid: 'lo5', exerciseId: '0586', sets: 3, reps: '12', weightKg: 35, restSec: 60 },
          { uid: 'lo6', exerciseId: '1372', sets: 4, reps: '15', weightKg: 35, restSec: 60 },
        ],
      },
    ],
  },
];
