import { useMemo, useState } from 'react';
import { BarChart3, BookOpen, CalendarDays, Dumbbell } from 'lucide-react';
import {
  ActiveWorkoutDraft,
  AppTab,
  DifficultyLevel,
  Exercise,
  WeeklyFrequency,
  WorkoutPlanDay,
  WorkoutSession,
} from './types';
import { BUILTIN_EXERCISES } from './data/exercises';
import {
  getLastExerciseSets,
  loadActiveDraft,
  loadCustomExercises,
  loadPlans,
  loadSelectedPlanFrequency,
  loadSelectedPlanLevel,
  loadSessions,
  loadVideoOverrides,
  saveActiveDraft,
  saveCustomExercises,
  savePlans,
  saveSelectedPlanFrequency,
  saveSelectedPlanLevel,
  saveSessions,
  saveVideoOverride,
} from './utils/storage';
import { WorkoutView } from './components/WorkoutView';
import { ExercisesView } from './components/ExercisesView';
import { PlanView } from './components/PlanView';
import { ProgressView } from './components/ProgressView';

export function App() {
  const [tab, setTab] = useState<AppTab>('workout');
  const [plans, setPlans] = useState<WorkoutPlanDay[]>(() => loadPlans());
  const [selectedFrequency, setSelectedFrequency] = useState<WeeklyFrequency>(() =>
    loadSelectedPlanFrequency(),
  );
  const [selectedLevel, setSelectedLevel] = useState<DifficultyLevel | 'all'>(() =>
    loadSelectedPlanLevel(),
  );
  const [sessions, setSessions] = useState<WorkoutSession[]>(() => loadSessions());
  const [draft, setDraft] = useState<ActiveWorkoutDraft | null>(() => loadActiveDraft());
  const [customExercises, setCustomExercises] = useState<Exercise[]>(() =>
    loadCustomExercises(),
  );
  const [videoOverrides, setVideoOverrides] = useState<Record<string, string>>(() =>
    loadVideoOverrides(),
  );

  const allExercises = useMemo(
    () => [...customExercises, ...BUILTIN_EXERCISES],
    [customExercises],
  );

  const handleUpdatePlans = (next: WorkoutPlanDay[]) => {
    setPlans(next);
    savePlans(next);
  };

  const handleSelectFrequency = (freq: WeeklyFrequency) => {
    setSelectedFrequency(freq);
    saveSelectedPlanFrequency(freq);
  };

  const handleSelectLevel = (level: DifficultyLevel | 'all') => {
    setSelectedLevel(level);
    saveSelectedPlanLevel(level);
  };

  const handleUpdateDraft = (next: ActiveWorkoutDraft | null) => {
    setDraft(next);
    saveActiveDraft(next);
  };

  const handleStartPlan = (planDay: WorkoutPlanDay) => {
    if (draft && !window.confirm('目前有進行中的訓練，確定要切換並開始新課表嗎？')) {
      return;
    }
    const newDraft: ActiveWorkoutDraft = {
      planDayId: planDay.id,
      name: planDay.name,
      startedAt: new Date().toISOString(),
      exercises: planDay.exercises.map((pe) => {
        const last = getLastExerciseSets(pe.exerciseId, sessions);
        const fallbackWeight = last?.sets[0]?.weight ?? 0;
        const fallbackReps = last?.sets[0]?.reps ?? pe.targetRepsMin;
        return {
          exerciseId: pe.exerciseId,
          sets: Array.from({ length: pe.targetSets }, (_, i) => ({
            id: `set_${Date.now()}_${pe.exerciseId}_${i}`,
            weight: last?.sets[i]?.weight ?? fallbackWeight,
            reps: last?.sets[i]?.reps ?? fallbackReps,
            completed: false,
          })),
        };
      }),
    };
    handleUpdateDraft(newDraft);
    setTab('workout');
  };

  const handleStartEmpty = () => {
    const newDraft: ActiveWorkoutDraft = {
      name: '自由訓練',
      startedAt: new Date().toISOString(),
      exercises: [],
    };
    handleUpdateDraft(newDraft);
    setTab('workout');
  };

  const handleFinishWorkout = (session: WorkoutSession) => {
    const nextSessions = [session, ...sessions];
    setSessions(nextSessions);
    saveSessions(nextSessions);
    handleUpdateDraft(null);
    setTab('progress');
  };

  const handleDeleteSession = (sessionId: string) => {
    const next = sessions.filter((s) => s.id !== sessionId);
    setSessions(next);
    saveSessions(next);
  };

  const handleAddCustomExercise = (ex: Exercise) => {
    const next = [ex, ...customExercises];
    setCustomExercises(next);
    saveCustomExercises(next);
  };

  const handleSaveVideoUrl = (exerciseId: string, url: string) => {
    saveVideoOverride(exerciseId, url);
    setVideoOverrides(loadVideoOverrides());
  };

  const handleDataImported = () => {
    setPlans(loadPlans());
    setSessions(loadSessions());
    setCustomExercises(loadCustomExercises());
    setVideoOverrides(loadVideoOverrides());
  };

  const navItems: Array<{ id: AppTab; label: string; icon: typeof Dumbbell }> = [
    { id: 'workout', label: '今日訓練', icon: Dumbbell },
    { id: 'exercises', label: '動作庫', icon: BookOpen },
    { id: 'plan', label: '課表', icon: CalendarDays },
    { id: 'progress', label: '紀錄', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <main className="mx-auto max-w-lg px-4 pt-4">
        {tab === 'workout' && (
          <WorkoutView
            plans={plans}
            selectedFrequency={selectedFrequency}
            onSelectFrequency={handleSelectFrequency}
            selectedLevel={selectedLevel}
            onSelectLevel={handleSelectLevel}
            exercises={allExercises}
            sessions={sessions}
            draft={draft}
            videoOverrides={videoOverrides}
            onSaveVideoUrl={handleSaveVideoUrl}
            onStartPlan={handleStartPlan}
            onStartEmpty={handleStartEmpty}
            onUpdateDraft={handleUpdateDraft}
            onFinishWorkout={handleFinishWorkout}
          />
        )}
        {tab === 'exercises' && (
          <ExercisesView
            exercises={allExercises}
            sessions={sessions}
            videoOverrides={videoOverrides}
            onSaveVideoUrl={handleSaveVideoUrl}
            onAddCustomExercise={handleAddCustomExercise}
          />
        )}
        {tab === 'plan' && (
          <PlanView
            plans={plans}
            selectedFrequency={selectedFrequency}
            onSelectFrequency={handleSelectFrequency}
            selectedLevel={selectedLevel}
            onSelectLevel={handleSelectLevel}
            exercises={allExercises}
            onUpdatePlans={handleUpdatePlans}
            onStartPlan={handleStartPlan}
          />
        )}
        {tab === 'progress' && (
          <ProgressView
            sessions={sessions}
            exercises={allExercises}
            onDeleteSession={handleDeleteSession}
            onDataImported={handleDataImported}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-zinc-950/95 backdrop-blur border-t border-zinc-800 pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto max-w-lg grid grid-cols-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            const showDot = item.id === 'workout' && draft !== null;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`relative flex flex-col items-center justify-center py-2.5 gap-1 text-11 font-medium transition ${
                  active ? 'text-emerald-400' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {showDot && (
                    <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  )}
                </div>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default App;
