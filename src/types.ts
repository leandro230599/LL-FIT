export type MuscleGroupId =
  | 'all'
  | 'pecho'
  | 'espalda'
  | 'piernas'
  | 'gluteos'
  | 'hombros'
  | 'biceps'
  | 'triceps'
  | 'abdomen'
  | 'pantorrillas'
  | 'antebrazos'
  | 'cardio';

export type SpecificMuscleGroupId = Exclude<MuscleGroupId, 'all'>;

export type JointId =
  | 'all'
  | 'hombros'
  | 'codos'
  | 'munecas'
  | 'cuello'
  | 'columna'
  | 'cadera'
  | 'rodillas'
  | 'tobillos';

export type DayOfWeek = 'lun' | 'mar' | 'mie' | 'jue' | 'vie' | 'sab' | 'dom';

export type WeightUnit = 'kg' | 'ladrillos';

export type ThemeId =
  | 'carbon-flame'
  | 'cyber-cyan'
  | 'neon-lime'
  | 'velvet-rose'
  | 'cosmos-purple'
  | 'solar-light'
  | 'blossom-pink'
  | 'ocean-light';

export interface Exercise {
  id: string;
  nameEs: string;
  nameEn: string;
  group: SpecificMuscleGroupId;
  bodyPart: string;
  bodyPartEs: string;
  target: string;
  targetEs: string;
  secondary: string[];
  secondaryEs: string[];
  equipment: string;
  equipmentEs: string;
  steps: string[];
  img: string;
  gif: string;
}

export interface JointMobilityItem {
  exerciseId: string;
  titleEs: string;
  joint: Exclude<JointId, 'all'>;
  phase: 'calentamiento' | 'enfriamiento' | 'ambos';
  prescription: string;
  musclesServed: string[];
  benefit: string;
  idealBefore: SpecificMuscleGroupId[];
}

export interface RoutineExercise {
  uid: string;
  exerciseId: string;
  sets: number;
  reps: string;
  weightKg: number;
  weightUnit?: WeightUnit;
  restSec: number; // 0 = opcional / sin descanso
  notes?: string;
}

export interface RoutineMobilityItem {
  uid: string;
  exerciseId: string;
  prescription: string;
  notes?: string;
}

export interface Routine {
  id: string;
  name: string;
  description: string;
  days: DayOfWeek[];
  color: string;
  isTemporary?: boolean;
  targetGroups?: SpecificMuscleGroupId[];
  autoInterleave?: boolean;
  mobility?: RoutineMobilityItem[];
  exercises: RoutineExercise[];
  createdAt: string;
}

export interface SplitDayPlan {
  day: DayOfWeek;
  label: string;
  focus: string;
  muscles: string[];
  isRest?: boolean;
}

export interface SplitRecommendation {
  id: string;
  name: string;
  tag: string;
  daysPerWeek: number;
  level: string;
  goal: string;
  summary: string;
  whyItWorks: string[];
  warmupTip: string;
  schedule: SplitDayPlan[];
  routines: Omit<Routine, 'createdAt'>[];
}

export interface ActiveSetLog {
  setNumber: number;
  weightKg: number;
  reps: number;
  completed: boolean;
}

export interface ActiveExerciseLog {
  uid: string;
  exerciseId: string;
  restSec: number;
  weightUnit: WeightUnit;
  sets: ActiveSetLog[];
}

export interface ActiveMobilityLog {
  uid: string;
  exerciseId: string;
  prescription: string;
  completed: boolean;
}

export interface ActiveWorkout {
  id: string;
  routineId: string;
  routineName: string;
  isTemporary?: boolean;
  startedAt: number;
  mobility?: ActiveMobilityLog[];
  exercises: ActiveExerciseLog[];
}

export interface WorkoutLog {
  id: string;
  routineId: string;
  routineName: string;
  date: string;
  durationSec: number;
  totalSets: number;
  totalVolumeKg: number;
  exerciseCount: number;
  muscleGroups: SpecificMuscleGroupId[];
}

export interface WeightEntry {
  id: string;
  exerciseId: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  weightUnit?: WeightUnit;
  reps: number;
  sets: number;
  rpe?: number;
  notes?: string;
  estimated1RM: number;
}

export interface BodyWeightEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  notes?: string;
}

export type AppTab = 'routines' | 'explore' | 'mobility' | 'workout' | 'tracker';
