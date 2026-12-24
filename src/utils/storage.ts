import {
  ActiveWorkoutDraft,
  DifficultyLevel,
  Exercise,
  LoggedSet,
  WeeklyFrequency,
  WorkoutPlanDay,
  WorkoutSession,
} from '../types';
import { DEFAULT_PLAN_DAYS } from '../data/defaultPlans';

const KEYS = {
  PLANS: 'ironlog_plans_v2',
  SESSIONS: 'ironlog_sessions_v1',
  ACTIVE_DRAFT: 'ironlog_active_draft_v1',
  CUSTOM_EXERCISES: 'ironlog_custom_exercises_v1',
  VIDEO_OVERRIDES: 'ironlog_video_overrides_v1',
  PLAN_LEVEL_FILTER: 'ironlog_plan_level_v2',
  PLAN_FREQUENCY_FILTER: 'ironlog_plan_freq_v1',
} as const;

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('Failed to persist to localStorage:', err);
  }
}

export function loadPlans(): WorkoutPlanDay[] {
  const saved = safeRead<WorkoutPlanDay[] | null>(KEYS.PLANS, null);
  if (!saved) return DEFAULT_PLAN_DAYS;
  return saved.map((p) => ({
    ...p,
    level: p.level ?? 'intermediate',
    frequency: p.frequency ?? 3,
  }));
}

export function savePlans(plans: WorkoutPlanDay[]): void {
  safeWrite(KEYS.PLANS, plans);
}

export function loadSelectedPlanLevel(): DifficultyLevel | 'all' {
  return safeRead<DifficultyLevel | 'all'>(KEYS.PLAN_LEVEL_FILTER, 'beginner');
}

export function saveSelectedPlanLevel(level: DifficultyLevel | 'all'): void {
  safeWrite(KEYS.PLAN_LEVEL_FILTER, level);
}

export function loadSelectedPlanFrequency(): WeeklyFrequency {
  const saved = safeRead<number>(KEYS.PLAN_FREQUENCY_FILTER, 3);
  if (saved === 3 || saved === 4 || saved === 5) return saved;
  return 3;
}

export function saveSelectedPlanFrequency(freq: WeeklyFrequency): void {
  safeWrite(KEYS.PLAN_FREQUENCY_FILTER, freq);
}

export function loadSessions(): WorkoutSession[] {
  return safeRead<WorkoutSession[]>(KEYS.SESSIONS, []);
}

export function saveSessions(sessions: WorkoutSession[]): void {
  safeWrite(KEYS.SESSIONS, sessions);
}

export function loadActiveDraft(): ActiveWorkoutDraft | null {
  return safeRead<ActiveWorkoutDraft | null>(KEYS.ACTIVE_DRAFT, null);
}

export function saveActiveDraft(draft: ActiveWorkoutDraft | null): void {
  if (!draft) {
    localStorage.removeItem(KEYS.ACTIVE_DRAFT);
    return;
  }
  safeWrite(KEYS.ACTIVE_DRAFT, draft);
}

export function loadCustomExercises(): Exercise[] {
  return safeRead<Exercise[]>(KEYS.CUSTOM_EXERCISES, []);
}

export function saveCustomExercises(exercises: Exercise[]): void {
  safeWrite(KEYS.CUSTOM_EXERCISES, exercises);
}

export function loadVideoOverrides(): Record<string, string> {
  return safeRead<Record<string, string>>(KEYS.VIDEO_OVERRIDES, {});
}

export function saveVideoOverride(exerciseId: string, url: string): void {
  const current = loadVideoOverrides();
  if (!url.trim()) {
    delete current[exerciseId];
  } else {
    current[exerciseId] = url.trim();
  }
  safeWrite(KEYS.VIDEO_OVERRIDES, current);
}

/**
 * Returns the raw GitHub URL for a free-exercise-db image path.
 */
export function getExerciseImageUrl(path: string): string {
  return `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/${path}`;
}

/**
 * Finds the most recent completed sets for a given exercise across past sessions.
 */
export function getLastExerciseSets(
  exerciseId: string,
  sessions: WorkoutSession[],
): { date: string; sets: LoggedSet[] } | null {
  for (const session of sessions) {
    const found = session.exercises.find((e) => e.exerciseId === exerciseId);
    if (found) {
      const completedSets = found.sets.filter((s) => s.completed);
      if (completedSets.length > 0) {
        return { date: session.finishedAt, sets: completedSets };
      }
    }
  }
  return null;
}

/**
 * Estimates 1RM using Epley formula: weight * (1 + reps / 30).
 */
export function estimateOneRM(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

/**
 * Computes total training volume (weight * reps) for a session.
 */
export function getSessionVolume(session: WorkoutSession): number {
  let total = 0;
  for (const ex of session.exercises) {
    for (const s of ex.sets) {
      if (s.completed) {
        total += s.weight * s.reps;
      }
    }
  }
  return Math.round(total);
}

/**
 * Suggests progressive overload if the user hit the upper rep bound on all completed sets last time.
 */
export function getProgressiveOverloadHint(
  exerciseId: string,
  targetRepsMax: number,
  sessions: WorkoutSession[],
): string | null {
  const last = getLastExerciseSets(exerciseId, sessions);
  if (!last || last.sets.length === 0) return null;
  const allHitMax = last.sets.every((s) => s.reps >= targetRepsMax);
  if (allHitMax) {
    const topWeight = Math.max(...last.sets.map((s) => s.weight));
    return topWeight > 0
      ? `上次已達目標上限 (${targetRepsMax} 下)，建議嘗試加至 ${topWeight + 2.5} kg`
      : `上次已達目標上限 (${targetRepsMax} 下)，可增加負重或組數`;
  }
  return null;
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  plans: WorkoutPlanDay[];
  sessions: WorkoutSession[];
  customExercises: Exercise[];
  videoOverrides: Record<string, string>;
}

export function exportAllData(): BackupPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    plans: loadPlans(),
    sessions: loadSessions(),
    customExercises: loadCustomExercises(),
    videoOverrides: loadVideoOverrides(),
  };
}

export function importAllData(payload: BackupPayload): void {
  if (!payload || typeof payload !== 'object') {
    throw new Error('無效的備份檔案格式');
  }
  if (Array.isArray(payload.plans)) savePlans(payload.plans);
  if (Array.isArray(payload.sessions)) saveSessions(payload.sessions);
  if (Array.isArray(payload.customExercises)) saveCustomExercises(payload.customExercises);
  if (payload.videoOverrides && typeof payload.videoOverrides === 'object') {
    safeWrite(KEYS.VIDEO_OVERRIDES, payload.videoOverrides);
  }
}
