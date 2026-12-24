import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Dumbbell,
  Flame,
  Info,
  Play,
  Plus,
  Search,
  SkipForward,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  ActiveWorkoutDraft,
  DifficultyLevel,
  Exercise,
  LoggedExercise,
  WeeklyFrequency,
  WorkoutPlanDay,
  WorkoutSession,
} from '../types';
import { FREQUENCY_LIST, FREQUENCY_SCHEDULES } from '../data/defaultPlans';
import { EQUIPMENT_LABELS, LEVEL_META, MUSCLE_META, MuscleSvgIcon } from './MuscleSvgIcon';
import {
  getLastExerciseSets,
  getProgressiveOverloadHint,
} from '../utils/storage';
import { ExerciseDetailModal } from './ExerciseDetailModal';

interface WorkoutViewProps {
  plans: WorkoutPlanDay[];
  selectedFrequency: WeeklyFrequency;
  onSelectFrequency: (freq: WeeklyFrequency) => void;
  selectedLevel: DifficultyLevel | 'all';
  onSelectLevel: (level: DifficultyLevel | 'all') => void;
  exercises: Exercise[];
  sessions: WorkoutSession[];
  draft: ActiveWorkoutDraft | null;
  videoOverrides: Record<string, string>;
  onSaveVideoUrl: (exerciseId: string, url: string) => void;
  onStartPlan: (planDay: WorkoutPlanDay) => void;
  onStartEmpty: () => void;
  onUpdateDraft: (draft: ActiveWorkoutDraft | null) => void;
  onFinishWorkout: (session: WorkoutSession) => void;
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function playRestChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [880, 1174].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.15, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.26);
    });
  } catch {
    // Ignore audio errors on restricted devices
  }
  if ('vibrate' in navigator) {
    navigator.vibrate([150, 80, 150]);
  }
}

export const WorkoutView: React.FC<WorkoutViewProps> = ({
  plans,
  selectedFrequency,
  onSelectFrequency,
  selectedLevel,
  onSelectLevel,
  exercises,
  sessions,
  draft,
  videoOverrides,
  onSaveVideoUrl,
  onStartPlan,
  onStartEmpty,
  onUpdateDraft,
  onFinishWorkout,
}) => {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [restRemaining, setRestRemaining] = useState<number | null>(null);
  const [restTotal, setRestTotal] = useState(90);
  const [detailExercise, setDetailExercise] = useState<Exercise | null>(null);
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const chimePlayedRef = useRef(false);

  const exerciseMap = new Map(exercises.map((e) => [e.id, e]));

  // Track workout elapsed time
  useEffect(() => {
    if (!draft) {
      setElapsedSec(0);
      setRestRemaining(null);
      return;
    }
    const updateElapsed = () => {
      const diff = Math.max(
        0,
        Math.floor((Date.now() - new Date(draft.startedAt).getTime()) / 1000),
      );
      setElapsedSec(diff);
    };
    updateElapsed();
    const timer = window.setInterval(updateElapsed, 1000);
    return () => window.clearInterval(timer);
  }, [draft?.startedAt]);

  // Rest countdown timer
  useEffect(() => {
    if (restRemaining === null) return;
    if (restRemaining <= 0) {
      if (!chimePlayedRef.current) {
        chimePlayedRef.current = true;
        playRestChime();
      }
      const timeout = window.setTimeout(() => setRestRemaining(null), 2500);
      return () => window.clearTimeout(timeout);
    }
    chimePlayedRef.current = false;
    const timer = window.setInterval(() => {
      setRestRemaining((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [restRemaining]);

  const startRestTimer = (seconds: number) => {
    chimePlayedRef.current = false;
    setRestTotal(seconds);
    setRestRemaining(seconds);
  };

  // ==================== IDLE / START SCREEN ====================
  if (!draft) {
    const freqPlans = plans.filter((p) => (p.frequency ?? 3) === selectedFrequency);
    const filteredPlans =
      selectedLevel === 'all'
        ? freqPlans
        : freqPlans.filter((p) => (p.level ?? 'intermediate') === selectedLevel);

    const scheduleInfo = FREQUENCY_SCHEDULES[selectedFrequency];

    const levelOptions: Array<{ id: DifficultyLevel | 'all'; label: string }> = [
      { id: 'beginner', label: '基礎' },
      { id: 'intermediate', label: '中階' },
      { id: 'advanced', label: '高階' },
      { id: 'all', label: '全部' },
    ];

    return (
      <div className="space-y-5 pb-24">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-zinc-100">今日訓練</h1>
            <p className="text-xs text-zinc-400">依每週可練天數與程度選擇課表，一鍵開練</p>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-xs text-zinc-300">
            <Flame className="w-3.5 h-3.5 text-orange-400" />
            <span>累積 {sessions.length} 次</span>
          </div>
        </div>

        <button
          onClick={onStartEmpty}
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-zinc-900 border border-dashed border-zinc-700 text-zinc-200 text-sm font-semibold hover:border-emerald-500/50 active:scale-[0.99] transition"
        >
          <Plus className="w-4 h-4 text-emerald-400" />
          開始空白自由訓練
        </button>

        {/* Step 1: Weekly Frequency Selector */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              每週可練天數
            </h2>
            <span className="text-11 text-emerald-400 font-medium">
              {scheduleInfo.muscleFrequency}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {FREQUENCY_LIST.map((freq) => {
              const info = FREQUENCY_SCHEDULES[freq];
              const isActive = selectedFrequency === freq;
              return (
                <button
                  key={freq}
                  onClick={() => onSelectFrequency(freq)}
                  className={`py-2.5 px-2 rounded-xl border text-center transition ${
                    isActive
                      ? 'bg-emerald-500/15 border-emerald-500 text-emerald-300'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <div className="text-sm font-bold">{info.label}</div>
                  <div className="text-[11px] mt-0.5 opacity-80 truncate">
                    {freq === 3 ? '全身 A/B' : freq === 4 ? '上下肢' : '推拉腿+上下'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Difficulty Level Selector */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              訓練難度
            </h2>
            <span className="text-11 text-zinc-500">
              顯示 {filteredPlans.length} 個課表
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {levelOptions.map((opt) => {
              const isActive = selectedLevel === opt.id;
              const activeClass =
                opt.id === 'all'
                  ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                  : LEVEL_META[opt.id].activeClass;
              return (
                <button
                  key={opt.id}
                  onClick={() => onSelectLevel(opt.id)}
                  className={`py-2 rounded-xl text-xs font-semibold border transition ${
                    isActive
                      ? activeClass
                      : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Schedule & Supercompensation Recovery Card */}
        <div className="rounded-2xl bg-zinc-900/70 border border-zinc-800/90 p-3.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-zinc-200">{scheduleInfo.splitName}</span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 flex-shrink-0">
              {scheduleInfo.recoveryWindow}
            </span>
          </div>
          <p className="text-xs text-zinc-300 leading-relaxed">{scheduleInfo.weeklyPattern}</p>
          <p className="text-[11px] text-zinc-400 leading-relaxed">{scheduleInfo.summary}</p>
        </div>

        <div className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            我的訓練課表
          </h2>
          {filteredPlans.length === 0 ? (
            <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800 p-6 text-center space-y-3">
              <p className="text-sm text-zinc-400">
                此天數與等級目前沒有課表，可至「課表」分頁新增或恢復預設課表。
              </p>
              <button
                onClick={() => onSelectLevel('all')}
                className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-200 text-xs font-semibold"
              >
                顯示此天數全部等級
              </button>
            </div>
          ) : (
            filteredPlans.map((plan) => {
              const overloadCount = plan.exercises.filter((pe) =>
                getProgressiveOverloadHint(pe.exerciseId, pe.targetRepsMax, sessions),
              ).length;
              const planLevel = plan.level ?? 'intermediate';

              return (
                <div
                  key={plan.id}
                  className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-11 px-2 py-0.5 rounded-full border font-semibold ${LEVEL_META[planLevel].badgeClass}`}
                        >
                          {LEVEL_META[planLevel].label}
                        </span>
                        <h3 className="text-base font-bold text-zinc-100">{plan.name}</h3>
                      </div>
                      <p className="text-xs text-zinc-400 mt-1">
                      {plan.exercises.length} 個動作・
                      {plan.exercises.reduce((s, e) => s + e.targetSets, 0)} 組
                    </p>
                  </div>
                  <button
                    onClick={() => onStartPlan(plan)}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold shadow-lg shadow-emerald-500/20 active:scale-95 transition"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    開始訓練
                  </button>
                </div>

                {overloadCount > 0 && (
                  <div className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-1.5">
                    <TrendingUp className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>有 {overloadCount} 個動作上次已達標，今天可嘗試加重！</span>
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {plan.exercises.map((pe, i) => {
                    const ex = exerciseMap.get(pe.exerciseId);
                    if (!ex) return null;
                    return (
                      <span
                        key={`${pe.exerciseId}_${i}`}
                        className="text-11 px-2.5 py-1 rounded-lg bg-zinc-950 text-zinc-300 border border-zinc-800"
                      >
                        {ex.name}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })
          )}
        </div>
      </div>
    );
  }

  // ==================== ACTIVE WORKOUT MODE ====================
  const activePlanDay = plans.find((p) => p.id === draft.planDayId);

  const completedSetsCount = draft.exercises.reduce(
    (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
    0,
  );
  const totalSetsCount = draft.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);

  const updateExercise = (exIdx: number, updater: (ex: LoggedExercise) => LoggedExercise) => {
    onUpdateDraft({
      ...draft,
      exercises: draft.exercises.map((ex, i) => (i === exIdx ? updater(ex) : ex)),
    });
  };

  const handleToggleSet = (exIdx: number, setIdx: number, restSeconds: number) => {
    const targetSet = draft.exercises[exIdx].sets[setIdx];
    const nextCompleted = !targetSet.completed;
    updateExercise(exIdx, (ex) => ({
      ...ex,
      sets: ex.sets.map((s, i) => (i === setIdx ? { ...s, completed: nextCompleted } : s)),
    }));
    if (nextCompleted) {
      startRestTimer(restSeconds);
    }
  };

  const handleFinish = () => {
    if (completedSetsCount === 0) {
      if (!window.confirm('目前還沒有勾選任何完成的組數，確定要直接結束並放棄這次紀錄嗎？')) {
        return;
      }
      onUpdateDraft(null);
      return;
    }
    const session: WorkoutSession = {
      id: `session_${Date.now()}`,
      planDayId: draft.planDayId,
      name: draft.name,
      startedAt: draft.startedAt,
      finishedAt: new Date().toISOString(),
      durationSeconds: elapsedSec,
      exercises: draft.exercises
        .map((ex) => ({
          ...ex,
          sets: ex.sets.filter((s) => s.completed),
        }))
        .filter((ex) => ex.sets.length > 0),
    };
    onFinishWorkout(session);
  };

  const handleDiscard = () => {
    if (window.confirm('確定要放棄本次進行中的訓練紀錄嗎？')) {
      onUpdateDraft(null);
    }
  };

  const handleAddExerciseMidWorkout = (exerciseId: string) => {
    const last = getLastExerciseSets(exerciseId, sessions);
    const defaultWeight = last?.sets[0]?.weight ?? 0;
    const defaultReps = last?.sets[0]?.reps ?? 10;
    const newEx: LoggedExercise = {
      exerciseId,
      sets: [0, 1, 2].map((idx) => ({
        id: `set_${Date.now()}_${idx}`,
        weight: last?.sets[idx]?.weight ?? defaultWeight,
        reps: last?.sets[idx]?.reps ?? defaultReps,
        completed: false,
      })),
    };
    onUpdateDraft({ ...draft, exercises: [...draft.exercises, newEx] });
    setShowAddPicker(false);
    setPickerQuery('');
  };

  const filteredPicker = exercises.filter((ex) => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return true;
    return ex.name.toLowerCase().includes(q) || ex.enName.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-4 pb-28">
      {/* Sticky Top Workout Bar */}
      <div className="sticky top-0 z-20 -mx-4 px-4 py-3 bg-zinc-950/95 backdrop-blur border-b border-zinc-800 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-base font-bold text-zinc-100 truncate">{draft.name}</h1>
            <div className="flex items-center gap-3 text-xs text-zinc-400">
              <span className="flex items-center gap-1 font-mono text-emerald-400">
                <Clock className="w-3.5 h-3.5" />
                {formatDuration(elapsedSec)}
              </span>
              <span>
                進度 {completedSetsCount}/{totalSetsCount} 組
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDiscard}
              className="px-2.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-400 hover:text-rose-400"
            >
              放棄
            </button>
            <button
              onClick={handleFinish}
              className="px-4 py-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold shadow-sm active:scale-95 transition"
            >
              完成訓練
            </button>
          </div>
        </div>

        {/* Rest Timer Banner */}
        {restRemaining !== null && (
          <div className="rounded-xl bg-zinc-900 border border-emerald-500/40 px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="text-xs text-zinc-400">
                {restRemaining === 0 ? (
                  <span className="text-emerald-400 font-bold">休息結束！準備下一組</span>
                ) : (
                  <>
                    組間休息：
                    <span className="font-mono text-base font-bold text-emerald-400 ml-1">
                      {formatDuration(restRemaining)}
                    </span>
                    <span className="text-11 text-zinc-500 ml-1.5">
                      / {formatDuration(restTotal)}
                    </span>
                  </>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setRestRemaining((r) => Math.max(0, (r ?? 0) - 15))}
                className="px-2 py-1 rounded-lg bg-zinc-800 text-xs text-zinc-300"
              >
                -15s
              </button>
              <button
                onClick={() => setRestRemaining((r) => (r ?? 0) + 15)}
                className="px-2 py-1 rounded-lg bg-zinc-800 text-xs text-zinc-300"
              >
                +15s
              </button>
              <button
                onClick={() => setRestRemaining(null)}
                className="p-1 rounded-lg bg-zinc-800 text-zinc-400 hover:text-zinc-200"
                aria-label="跳過休息"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Logged Exercise Cards */}
      <div className="space-y-4">
        {draft.exercises.map((loggedEx, exIdx) => {
          const ex = exerciseMap.get(loggedEx.exerciseId);
          if (!ex) return null;

          const planEx = activePlanDay?.exercises.find(
            (pe) => pe.exerciseId === loggedEx.exerciseId,
          );
          const restSec = planEx?.restSeconds ?? 90;
          const lastRecord = getLastExerciseSets(loggedEx.exerciseId, sessions);
          const overloadHint = planEx
            ? getProgressiveOverloadHint(loggedEx.exerciseId, planEx.targetRepsMax, sessions)
            : null;

          return (
            <div
              key={`${loggedEx.exerciseId}_${exIdx}`}
              className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-4 space-y-3"
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-2">
                <button
                  onClick={() => setDetailExercise(ex)}
                  className="flex items-center gap-3 text-left min-w-0 flex-1"
                >
                  <MuscleSvgIcon group={ex.muscleGroup} size={40} className="flex-shrink-0" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h2 className="text-base font-bold text-zinc-100 truncate">{ex.name}</h2>
                      <Info className="w-3.5 h-3.5 text-zinc-500 flex-shrink-0" />
                    </div>
                    <p className="text-xs text-zinc-400">
                      {planEx
                        ? `目標 ${planEx.targetSets} 組 × ${planEx.targetRepsMin}-${planEx.targetRepsMax} 下・休 ${restSec}s`
                        : EQUIPMENT_LABELS[ex.equipment]}
                    </p>
                  </div>
                </button>
                <button
                  onClick={() =>
                    onUpdateDraft({
                      ...draft,
                      exercises: draft.exercises.filter((_, i) => i !== exIdx),
                    })
                  }
                  className="p-1.5 rounded-lg text-zinc-600 hover:text-rose-400"
                  aria-label="移除動作"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {overloadHint && (
                <div className="flex items-center gap-1.5 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-1.5">
                  <TrendingUp className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{overloadHint}</span>
                </div>
              )}

              {/* Set Table Header */}
              <div className="grid grid-cols-[24px_minmax(0,1fr)_76px_62px_44px] gap-1.5 text-11 text-zinc-500 px-1 text-center">
                <span>組</span>
                <span className="text-left">上次</span>
                <span>重量(kg)</span>
                <span>次數</span>
                <span>完成</span>
              </div>

              {/* Sets */}
              <div className="space-y-2">
                {loggedEx.sets.map((set, setIdx) => {
                  const prevSet = lastRecord?.sets[setIdx];
                  return (
                    <div
                      key={set.id}
                      className={`grid grid-cols-[24px_minmax(0,1fr)_76px_62px_44px] gap-1.5 items-center rounded-xl p-1.5 transition ${
                        set.completed
                          ? 'bg-emerald-500/10 border border-emerald-500/25'
                          : 'bg-zinc-950/60 border border-zinc-800/80'
                      }`}
                    >
                      <span className="text-xs font-bold text-zinc-400 text-center">
                        {setIdx + 1}
                      </span>
                      <span className="text-xs text-zinc-500 truncate">
                        {prevSet ? `${prevSet.weight}kg × ${prevSet.reps}` : '—'}
                      </span>
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        value={set.weight}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          updateExercise(exIdx, (exItem) => ({
                            ...exItem,
                            sets: exItem.sets.map((s, i) =>
                              i === setIdx ? { ...s, weight: val } : s,
                            ),
                          }));
                        }}
                        className="w-full rounded-lg bg-zinc-900 border border-zinc-700/80 py-2 text-center text-sm font-semibold text-zinc-100 focus:outline-none focus:border-emerald-500"
                      />
                      <input
                        type="number"
                        min={0}
                        value={set.reps}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          updateExercise(exIdx, (exItem) => ({
                            ...exItem,
                            sets: exItem.sets.map((s, i) =>
                              i === setIdx ? { ...s, reps: val } : s,
                            ),
                          }));
                        }}
                        className="w-full rounded-lg bg-zinc-900 border border-zinc-700/80 py-2 text-center text-sm font-semibold text-zinc-100 focus:outline-none focus:border-emerald-500"
                      />
                      <button
                        onClick={() => handleToggleSet(exIdx, setIdx, restSec)}
                        className={`h-10 w-full rounded-xl flex items-center justify-center transition active:scale-90 ${
                          set.completed
                            ? 'bg-emerald-500 text-zinc-950'
                            : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                        }`}
                        aria-label="標記完成"
                      >
                        <Check className="w-5 h-5 stroke-[2.5]" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Add / Remove Set */}
              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => {
                    const lastSet = loggedEx.sets[loggedEx.sets.length - 1];
                    updateExercise(exIdx, (exItem) => ({
                      ...exItem,
                      sets: [
                        ...exItem.sets,
                        {
                          id: `set_${Date.now()}`,
                          weight: lastSet?.weight ?? 0,
                          reps: lastSet?.reps ?? 10,
                          completed: false,
                        },
                      ],
                    }));
                  }}
                  className="flex-1 py-2 rounded-xl bg-zinc-800/80 hover:bg-zinc-800 text-xs font-semibold text-zinc-300"
                >
                  + 新增一組
                </button>
                {loggedEx.sets.length > 1 && (
                  <button
                    onClick={() =>
                      updateExercise(exIdx, (exItem) => ({
                        ...exItem,
                        sets: exItem.sets.slice(0, -1),
                      }))
                    }
                    className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-500"
                  >
                    減一組
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Exercise Mid-Workout */}
      <button
        onClick={() => setShowAddPicker(true)}
        className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-200 text-sm font-semibold hover:border-zinc-700"
      >
        <Dumbbell className="w-4 h-4 text-emerald-400" />
        臨時加入動作
      </button>

      {/* Exercise Detail Modal */}
      {detailExercise && (
        <ExerciseDetailModal
          exercise={detailExercise}
          sessions={sessions}
          videoUrlOverride={videoOverrides[detailExercise.id]}
          onSaveVideoUrl={onSaveVideoUrl}
          onClose={() => setDetailExercise(null)}
        />
      )}

      {/* Mid-workout Exercise Picker */}
      {showAddPicker && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={() => setShowAddPicker(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[80vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-zinc-900 border border-zinc-800 overflow-hidden"
          >
            <div className="p-4 border-b border-zinc-800 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-zinc-100">加入訓練動作</h3>
                <button
                  onClick={() => setShowAddPicker(false)}
                  className="p-1.5 rounded-full bg-zinc-800 text-zinc-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="relative">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  autoFocus
                  value={pickerQuery}
                  onChange={(e) => setPickerQuery(e.target.value)}
                  placeholder="搜尋動作..."
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 pl-9 pr-3 py-2 text-sm text-zinc-100"
                />
              </div>
            </div>
            <div className="overflow-y-auto p-3 space-y-2">
              {filteredPicker.map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => handleAddExerciseMidWorkout(ex.id)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-zinc-950/60 hover:bg-zinc-800 border border-zinc-800/80 text-left"
                >
                  <MuscleSvgIcon group={ex.muscleGroup} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-zinc-100 truncate">{ex.name}</p>
                    <p className="text-11 text-zinc-500">
                      {MUSCLE_META[ex.muscleGroup].label}・{EQUIPMENT_LABELS[ex.equipment]}
                    </p>
                  </div>
                  <Plus className="w-4 h-4 text-emerald-400" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
