import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Play,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  DifficultyLevel,
  Exercise,
  PlanExercise,
  WeeklyFrequency,
  WorkoutPlanDay,
} from '../types';
import { EQUIPMENT_LABELS, LEVEL_META, MUSCLE_META, MuscleSvgIcon } from './MuscleSvgIcon';
import { DEFAULT_PLAN_DAYS, FREQUENCY_LIST, FREQUENCY_SCHEDULES } from '../data/defaultPlans';

interface PlanViewProps {
  plans: WorkoutPlanDay[];
  selectedFrequency: WeeklyFrequency;
  onSelectFrequency: (freq: WeeklyFrequency) => void;
  selectedLevel: DifficultyLevel | 'all';
  onSelectLevel: (level: DifficultyLevel | 'all') => void;
  exercises: Exercise[];
  onUpdatePlans: (plans: WorkoutPlanDay[]) => void;
  onStartPlan: (planDay: WorkoutPlanDay) => void;
}

export const PlanView: React.FC<PlanViewProps> = ({
  plans,
  selectedFrequency,
  onSelectFrequency,
  selectedLevel,
  onSelectLevel,
  exercises,
  onUpdatePlans,
  onStartPlan,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(plans[0]?.id ?? null);
  const [pickerPlanId, setPickerPlanId] = useState<string | null>(null);
  const [pickerQuery, setPickerQuery] = useState('');
  const [newDayName, setNewDayName] = useState('');
  const [newDayLevel, setNewDayLevel] = useState<DifficultyLevel>(
    selectedLevel === 'all' ? 'beginner' : selectedLevel,
  );
  const [showNewDay, setShowNewDay] = useState(false);

  const exerciseMap = new Map(exercises.map((e) => [e.id, e]));

  const updatePlan = (planId: string, updater: (p: WorkoutPlanDay) => WorkoutPlanDay) => {
    onUpdatePlans(plans.map((p) => (p.id === planId ? updater(p) : p)));
  };

  const handleAddExerciseToPlan = (planId: string, exerciseId: string) => {
    updatePlan(planId, (p) => {
      if (p.exercises.some((e) => e.exerciseId === exerciseId)) return p;
      const item: PlanExercise = {
        exerciseId,
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 12,
        restSeconds: 90,
      };
      return { ...p, exercises: [...p.exercises, item] };
    });
    setPickerPlanId(null);
    setPickerQuery('');
  };

  const handleCreateDay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDayName.trim()) return;
    const newDay: WorkoutPlanDay = {
      id: `plan_${Date.now()}`,
      name: newDayName.trim(),
      level: newDayLevel,
      frequency: selectedFrequency,
      focus: ['chest'],
      exercises: [],
    };
    onUpdatePlans([...plans, newDay]);
    setExpandedId(newDay.id);
    setNewDayName('');
    setShowNewDay(false);
    if (selectedLevel !== 'all' && selectedLevel !== newDayLevel) {
      onSelectLevel(newDayLevel);
    }
  };

  const handleResetDefault = () => {
    if (
      window.confirm(
        '確定要恢復預設的「每週 3 / 4 / 5 天 × 基礎 / 中階 / 高階」完整課表嗎？目前的課表調整將會被覆蓋。',
      )
    ) {
      onUpdatePlans(DEFAULT_PLAN_DAYS);
      const firstMatch = DEFAULT_PLAN_DAYS.find(
        (p) =>
          (p.frequency ?? 3) === selectedFrequency &&
          (selectedLevel === 'all' || p.level === selectedLevel),
      );
      setExpandedId(firstMatch?.id ?? DEFAULT_PLAN_DAYS[0].id);
    }
  };

  const freqPlans = plans.filter((p) => (p.frequency ?? 3) === selectedFrequency);
  const visiblePlans =
    selectedLevel === 'all'
      ? freqPlans
      : freqPlans.filter((p) => (p.level ?? 'intermediate') === selectedLevel);
  const scheduleInfo = FREQUENCY_SCHEDULES[selectedFrequency];

  const filteredPickerExercises = exercises.filter((ex) => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return true;
    return ex.name.toLowerCase().includes(q) || ex.enName.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-4 pb-24">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-zinc-100">課表與進度規劃</h1>
          <p className="text-xs text-zinc-400">設定目標組數、次數區間與組間休息時間</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleResetDefault}
            className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200"
            title="恢復預設分級課表"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setNewDayLevel(selectedLevel === 'all' ? 'beginner' : selectedLevel);
              setShowNewDay(true);
            }}
            className="flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold active:scale-95 transition"
          >
            <Plus className="w-4 h-4" />
            新增課表
          </button>
        </div>
      </div>

      {/* Frequency Selector */}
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

      {/* Level Filter Tabs */}
      <div className="grid grid-cols-4 gap-2">
        {(
          [
            { id: 'beginner', label: '基礎' },
            { id: 'intermediate', label: '中階' },
            { id: 'advanced', label: '高階' },
            { id: 'all', label: '全部' },
          ] as Array<{ id: DifficultyLevel | 'all'; label: string }>
        ).map((opt) => {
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

      {/* Schedule & Supercompensation Recovery Card */}
      <div className="rounded-2xl bg-zinc-900/70 border border-zinc-800/90 p-3.5 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-zinc-200">{scheduleInfo.splitName}</span>
          <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 flex-shrink-0">
            {scheduleInfo.muscleFrequency}
          </span>
        </div>
        <p className="text-xs text-zinc-300 leading-relaxed">{scheduleInfo.weeklyPattern}</p>
        <p className="text-[11px] text-zinc-400 leading-relaxed">{scheduleInfo.summary}</p>
      </div>

      {showNewDay && (
        <form
          onSubmit={handleCreateDay}
          className="space-y-3 p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800"
        >
          <div className="flex gap-2">
            <input
              autoFocus
              value={newDayName}
              onChange={(e) => setNewDayName(e.target.value)}
              placeholder="輸入課表名稱（如：上肢訓練日）"
              className="flex-1 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-zinc-100"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold"
            >
              建立
            </button>
            <button
              type="button"
              onClick={() => setShowNewDay(false)}
              className="p-2 rounded-xl bg-zinc-800 text-zinc-400"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-400">等級：</span>
            {(['beginner', 'intermediate', 'advanced'] as DifficultyLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setNewDayLevel(lvl)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold border transition ${
                  newDayLevel === lvl
                    ? LEVEL_META[lvl].activeClass
                    : 'bg-zinc-950 text-zinc-400 border-zinc-800'
                }`}
              >
                {LEVEL_META[lvl].label}
              </button>
            ))}
          </div>
        </form>
      )}

      {/* Plan Days */}
      <div className="space-y-3">
        {visiblePlans.length === 0 ? (
          <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800 p-6 text-center space-y-2">
            <p className="text-sm text-zinc-400">此等級目前沒有課表，可點擊右上方「新增課表」或「恢復預設」。</p>
          </div>
        ) : (
          visiblePlans.map((plan) => {
            const isOpen = expandedId === plan.id;
            const planLevel = plan.level ?? 'intermediate';
            return (
              <div
                key={plan.id}
                className="rounded-2xl bg-zinc-900/90 border border-zinc-800 overflow-hidden"
              >
                {/* Plan Header */}
                <div className="flex items-center justify-between p-4 gap-2">
                  <button
                    onClick={() => setExpandedId(isOpen ? null : plan.id)}
                    className="flex-1 flex items-center justify-between text-left min-w-0"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-11 px-2 py-0.5 rounded-full border font-semibold flex-shrink-0 ${LEVEL_META[planLevel].badgeClass}`}
                        >
                          {LEVEL_META[planLevel].label}
                        </span>
                        <h2 className="text-base font-bold text-zinc-100 truncate">{plan.name}</h2>
                      </div>
                      <p className="text-xs text-zinc-400 mt-1">
                      {plan.exercises.length} 個動作・預估{' '}
                      {plan.exercises.reduce((acc, e) => acc + e.targetSets, 0)} 總組數
                    </p>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-zinc-500 flex-shrink-0 ml-2" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-zinc-500 flex-shrink-0 ml-2" />
                  )}
                </button>
                <button
                  onClick={() => onStartPlan(plan)}
                  className="flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-xs font-bold hover:bg-emerald-500/25 active:scale-95 transition flex-shrink-0"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  開練
                </button>
              </div>

              {/* Expanded Plan Exercises */}
              {isOpen && (
                <div className="border-t border-zinc-800/80 p-3.5 space-y-3 bg-zinc-950/40">
                  {/* Plan Level Switcher */}
                  <div className="flex items-center justify-between gap-2 px-1">
                    <span className="text-xs text-zinc-400">課表等級</span>
                    <div className="flex gap-1.5">
                      {(['beginner', 'intermediate', 'advanced'] as DifficultyLevel[]).map(
                        (lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() =>
                              updatePlan(plan.id, (p) => ({ ...p, level: lvl }))
                            }
                            className={`px-2.5 py-1 rounded-lg text-11 font-semibold border transition ${
                              planLevel === lvl
                                ? LEVEL_META[lvl].activeClass
                                : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200'
                            }`}
                          >
                            {LEVEL_META[lvl].label}
                          </button>
                        ),
                      )}
                    </div>
                  </div>
                  {plan.exercises.length === 0 ? (
                    <p className="text-xs text-zinc-500 text-center py-4">
                      尚未加入動作，點擊下方按鈕新增。
                    </p>
                  ) : (
                    plan.exercises.map((item, idx) => {
                      const ex = exerciseMap.get(item.exerciseId);
                      if (!ex) return null;
                      return (
                        <div
                          key={`${item.exerciseId}_${idx}`}
                          className="rounded-xl bg-zinc-900 border border-zinc-800 p-3 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <MuscleSvgIcon group={ex.muscleGroup} size={34} />
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-zinc-100 truncate">
                                  {ex.name}
                                </p>
                                <p className="text-11 text-zinc-500">
                                  {MUSCLE_META[ex.muscleGroup].label}・
                                  {EQUIPMENT_LABELS[ex.equipment]}
                                </p>
                              </div>
                            </div>
                            <button
                              onClick={() =>
                                updatePlan(plan.id, (p) => ({
                                  ...p,
                                  exercises: p.exercises.filter((_, i) => i !== idx),
                                }))
                              }
                              className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-zinc-800"
                              aria-label="移除動作"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="grid grid-cols-4 gap-2 text-xs">
                            <label className="block">
                              <span className="text-2xs text-zinc-500 block mb-0.5">組數</span>
                              <input
                                type="number"
                                min={1}
                                max={12}
                                value={item.targetSets}
                                onChange={(e) => {
                                  const val = Math.max(1, Number(e.target.value) || 1);
                                  updatePlan(plan.id, (p) => ({
                                    ...p,
                                    exercises: p.exercises.map((it, i) =>
                                      i === idx ? { ...it, targetSets: val } : it,
                                    ),
                                  }));
                                }}
                                className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2 py-1.5 text-center text-zinc-100"
                              />
                            </label>
                            <label className="block">
                              <span className="text-2xs text-zinc-500 block mb-0.5">最少下</span>
                              <input
                                type="number"
                                min={1}
                                max={50}
                                value={item.targetRepsMin}
                                onChange={(e) => {
                                  const val = Math.max(1, Number(e.target.value) || 1);
                                  updatePlan(plan.id, (p) => ({
                                    ...p,
                                    exercises: p.exercises.map((it, i) =>
                                      i === idx ? { ...it, targetRepsMin: val } : it,
                                    ),
                                  }));
                                }}
                                className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2 py-1.5 text-center text-zinc-100"
                              />
                            </label>
                            <label className="block">
                              <span className="text-2xs text-zinc-500 block mb-0.5">最多下</span>
                              <input
                                type="number"
                                min={1}
                                max={50}
                                value={item.targetRepsMax}
                                onChange={(e) => {
                                  const val = Math.max(1, Number(e.target.value) || 1);
                                  updatePlan(plan.id, (p) => ({
                                    ...p,
                                    exercises: p.exercises.map((it, i) =>
                                      i === idx ? { ...it, targetRepsMax: val } : it,
                                    ),
                                  }));
                                }}
                                className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2 py-1.5 text-center text-zinc-100"
                              />
                            </label>
                            <label className="block">
                              <span className="text-2xs text-zinc-500 block mb-0.5">休息(秒)</span>
                              <input
                                type="number"
                                min={15}
                                step={15}
                                max={300}
                                value={item.restSeconds}
                                onChange={(e) => {
                                  const val = Math.max(15, Number(e.target.value) || 60);
                                  updatePlan(plan.id, (p) => ({
                                    ...p,
                                    exercises: p.exercises.map((it, i) =>
                                      i === idx ? { ...it, restSeconds: val } : it,
                                    ),
                                  }));
                                }}
                                className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-2 py-1.5 text-center text-zinc-100"
                              />
                            </label>
                          </div>
                        </div>
                      );
                    })
                  )}

                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => setPickerPlanId(plan.id)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold"
                    >
                      <Plus className="w-4 h-4" />
                      加入動作到課表
                    </button>
                    {plans.length > 1 && (
                      <button
                        onClick={() => {
                          if (window.confirm(`確定要刪除「${plan.name}」嗎？`)) {
                            onUpdatePlans(plans.filter((p) => p.id !== plan.id));
                          }
                        }}
                        className="px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-rose-400 text-xs"
                      >
                        刪除課表
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })
        )}
      </div>

      {/* Exercise Picker Modal */}
      {pickerPlanId && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={() => setPickerPlanId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[80vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-zinc-900 border border-zinc-800 overflow-hidden"
          >
            <div className="p-4 border-b border-zinc-800 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-zinc-100">選擇要加入的動作</h3>
                <button
                  onClick={() => setPickerPlanId(null)}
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
              {filteredPickerExercises.map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => handleAddExerciseToPlan(pickerPlanId, ex.id)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-zinc-950/60 hover:bg-zinc-800 border border-zinc-800/80 text-left"
                >
                  <MuscleSvgIcon group={ex.muscleGroup} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-zinc-100 truncate">{ex.name}</p>
                    <p className="text-11 text-zinc-500">
                      {MUSCLE_META[ex.muscleGroup].label}・{EQUIPMENT_LABELS[ex.equipment]}・
                      {LEVEL_META[ex.level].label}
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
