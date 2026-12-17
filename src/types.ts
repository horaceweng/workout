export type MuscleGroup = 'chest' | 'back' | 'legs' | 'shoulders' | 'arms' | 'core';

export type EquipmentType =
  | 'barbell'
  | 'dumbbell'
  | 'cable'
  | 'machine'
  | 'bodyweight'
  | 'kettlebell';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export interface Exercise {
  id: string;
  name: string;
  enName: string;
  muscleGroup: MuscleGroup;
  secondaryMuscles: string[];
  equipment: EquipmentType;
  level: DifficultyLevel;
  steps: string[];
  tips: string[];
  commonMistakes: string[];
  imagePaths: string[];
  videoUrl?: string;
  isCustom?: boolean;
}

export interface PlanExercise {
  exerciseId: string;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  restSeconds: number;
}

export interface WorkoutPlanDay {
  id: string;
  name: string;
  level?: DifficultyLevel;
  focus: MuscleGroup[];
  exercises: PlanExercise[];
}

export interface LoggedSet {
  id: string;
  weight: number;
  reps: number;
  completed: boolean;
  rpe?: number;
}

export interface LoggedExercise {
  exerciseId: string;
  sets: LoggedSet[];
  note?: string;
}

export interface WorkoutSession {
  id: string;
  planDayId?: string;
  name: string;
  startedAt: string;
  finishedAt: string;
  durationSeconds: number;
  exercises: LoggedExercise[];
}

export interface ActiveWorkoutDraft {
  planDayId?: string;
  name: string;
  startedAt: string;
  exercises: LoggedExercise[];
}

export type AppTab = 'workout' | 'exercises' | 'plan' | 'progress';
