import type {
  ActiveWorkout,
  BodyWeightEntry,
  Routine,
  ThemeId,
  WeightEntry,
  WorkoutLog,
} from '../types';
import { STARTER_TEMPLATES } from '../data/constants';
import { THEME_MAP } from '../data/themes';

const KEYS = {
  routines: 'llfit_routines_v1',
  legacyRoutines: 'pulso_routines_v1',
  favorites: 'llfit_favorites_v1',
  legacyFavorites: 'pulso_favorites_v1',
  history: 'llfit_history_v1',
  legacyHistory: 'pulso_history_v1',
  activeWorkout: 'llfit_active_workout_v1',
  legacyActiveWorkout: 'pulso_active_workout_v1',
  theme: 'llfit_theme_v2',
  legacyTheme: 'llfit_theme_v1',
  weightEntries: 'llfit_weight_entries_v1',
  bodyWeight: 'llfit_body_weight_v1',
  animateGifs: 'llfit_animate_gifs_v1',
};

function readWithMigration(primaryKey: string, legacyKey: string): string | null {
  try {
    const val = localStorage.getItem(primaryKey);
    if (val !== null) return val;
    const legacy = localStorage.getItem(legacyKey);
    if (legacy !== null) {
      localStorage.setItem(primaryKey, legacy);
      return legacy;
    }
    return null;
  } catch {
    return null;
  }
}

export function createDefaultRoutines(): Routine[] {
  const now = new Date().toISOString();
  return STARTER_TEMPLATES[0].routines.map((r) => ({
    ...r,
    createdAt: now,
  }));
}

export function loadRoutines(): Routine[] {
  try {
    const raw = readWithMigration(KEYS.routines, KEYS.legacyRoutines);
    if (!raw) {
      const defaults = createDefaultRoutines();
      saveRoutines(defaults);
      return defaults;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : createDefaultRoutines();
  } catch {
    return createDefaultRoutines();
  }
}

export function saveRoutines(routines: Routine[]): void {
  try {
    localStorage.setItem(KEYS.routines, JSON.stringify(routines));
  } catch {
    // ignore storage quota errors
  }
}

export function loadFavorites(): string[] {
  try {
    const raw = readWithMigration(KEYS.favorites, KEYS.legacyFavorites);
    if (!raw) return ['0025', '0043', '0652', '0032'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveFavorites(ids: string[]): void {
  try {
    localStorage.setItem(KEYS.favorites, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function loadHistory(): WorkoutLog[] {
  try {
    const raw = readWithMigration(KEYS.history, KEYS.legacyHistory);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(logs: WorkoutLog[]): void {
  try {
    localStorage.setItem(KEYS.history, JSON.stringify(logs));
  } catch {
    // ignore
  }
}

export function loadActiveWorkout(): ActiveWorkout | null {
  try {
    const raw = readWithMigration(KEYS.activeWorkout, KEYS.legacyActiveWorkout);
    if (!raw) return null;
    return JSON.parse(raw) as ActiveWorkout;
  } catch {
    return null;
  }
}

export function saveActiveWorkout(workout: ActiveWorkout | null): void {
  try {
    if (!workout) {
      localStorage.removeItem(KEYS.activeWorkout);
    } else {
      localStorage.setItem(KEYS.activeWorkout, JSON.stringify(workout));
    }
  } catch {
    // ignore
  }
}

export function loadTheme(): ThemeId {
  try {
    const raw = readWithMigration(KEYS.theme, KEYS.legacyTheme);
    if (raw && raw in THEME_MAP) return raw as ThemeId;
    if (raw === 'light') return 'solar-light';
    return 'carbon-flame';
  } catch {
    return 'carbon-flame';
  }
}

export function saveTheme(theme: ThemeId): void {
  try {
    localStorage.setItem(KEYS.theme, theme);
  } catch {
    // ignore
  }
}

export function loadAnimateGifs(): boolean {
  try {
    const raw = localStorage.getItem(KEYS.animateGifs);
    if (raw === 'false') return false;
    return true; // Animated GIFs ON by default
  } catch {
    return true;
  }
}

export function saveAnimateGifs(animate: boolean): void {
  try {
    localStorage.setItem(KEYS.animateGifs, String(animate));
  } catch {
    // ignore
  }
}

export function calculateEstimated1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0) return 0;
  if (reps <= 1) return Math.round(weightKg * 10) / 10;
  // Epley formula
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

export function loadWeightEntries(): WeightEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.weightEntries);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWeightEntries(entries: WeightEntry[]): void {
  try {
    localStorage.setItem(KEYS.weightEntries, JSON.stringify(entries));
  } catch {
    // ignore
  }
}

export function loadBodyWeightEntries(): BodyWeightEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.bodyWeight);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveBodyWeightEntries(entries: BodyWeightEntry[]): void {
  try {
    localStorage.setItem(KEYS.bodyWeight, JSON.stringify(entries));
  } catch {
    // ignore
  }
}

export function playRestTimerBeep(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [880, 1174.66].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.16);
      gain.gain.setValueAtTime(0.001, now + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.16 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.16);
      osc.stop(now + idx * 0.16 + 0.2);
    });
  } catch {
    // ignore audio block
  }
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const hrs = Math.floor(mins / 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins % 60).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
