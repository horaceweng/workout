import React, { useMemo, useState } from 'react';
import { ChevronRight, Plus, Search, X } from 'lucide-react';
import { DifficultyLevel, EquipmentType, Exercise, MuscleGroup, WorkoutSession } from '../types';
import { EQUIPMENT_LABELS, LEVEL_META, MUSCLE_META, MuscleSvgIcon } from './MuscleSvgIcon';
import { ExerciseDetailModal } from './ExerciseDetailModal';

interface ExercisesViewProps {
  exercises: Exercise[];
  sessions: WorkoutSession[];
  videoOverrides: Record<string, string>;
  onSaveVideoUrl: (exerciseId: string, url: string) => void;
  onAddCustomExercise: (exercise: Exercise) => void;
}

const MUSCLE_FILTERS: Array<{ id: MuscleGroup | 'all'; label: string }> = [
  { id: 'all', label: '全部肌群' },
  { id: 'chest', label: '胸' },
  { id: 'back', label: '背' },
  { id: 'legs', label: '腿' },
  { id: 'shoulders', label: '肩' },
  { id: 'arms', label: '手臂' },
  { id: 'core', label: '核心' },
];

const EQUIPMENT_FILTERS: Array<{ id: EquipmentType | 'all'; label: string }> = [
  { id: 'all', label: '全部器材' },
  { id: 'barbell', label: '槓鈴' },
  { id: 'dumbbell', label: '啞鈴' },
  { id: 'cable', label: '滑輪纜繩' },
  { id: 'machine', label: '機械器材' },
  { id: 'bodyweight', label: '徒手' },
  { id: 'kettlebell', label: '壺鈴' },
];

const LEVEL_FILTERS: Array<{ id: DifficultyLevel | 'all'; label: string }> = [
  { id: 'all', label: '全部難度' },
  { id: 'beginner', label: '基礎' },
  { id: 'intermediate', label: '中階' },
  { id: 'advanced', label: '高階' },
];

export const ExercisesView: React.FC<ExercisesViewProps> = ({
  exercises,
  sessions,
  videoOverrides,
  onSaveVideoUrl,
  onAddCustomExercise,
}) => {
  const [query, setQuery] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroup | 'all'>('all');
  const [eqFilter, setEqFilter] = useState<EquipmentType | 'all'>('all');
  const [levelFilter, setLevelFilter] = useState<DifficultyLevel | 'all'>('all');
  const [selected, setSelected] = useState<Exercise | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Custom exercise form state
  const [newName, setNewName] = useState('');
  const [newEnName, setNewEnName] = useState('');
  const [newMuscle, setNewMuscle] = useState<MuscleGroup>('chest');
  const [newEquipment, setNewEquipment] = useState<EquipmentType>('machine');
  const [newLevel, setNewLevel] = useState<DifficultyLevel>('beginner');
  const [newStep, setNewStep] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (muscleFilter !== 'all' && ex.muscleGroup !== muscleFilter) return false;
      if (eqFilter !== 'all' && ex.equipment !== eqFilter) return false;
      if (levelFilter !== 'all' && ex.level !== levelFilter) return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.enName.toLowerCase().includes(q) ||
        ex.secondaryMuscles.some((m) => m.toLowerCase().includes(q))
      );
    });
  }, [exercises, query, muscleFilter, eqFilter, levelFilter]);

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const custom: Exercise = {
      id: `custom_${Date.now()}`,
      name: newName.trim(),
      enName: newEnName.trim() || 'Custom Exercise',
      muscleGroup: newMuscle,
      secondaryMuscles: [],
      equipment: newEquipment,
      level: newLevel,
      steps: newStep.trim() ? [newStep.trim()] : ['保持核心穩定，依目標肌群控制離心與向心發力。'],
      tips: [],
      commonMistakes: [],
      imagePaths: [],
      isCustom: true,
    };
    onAddCustomExercise(custom);
    setNewName('');
    setNewEnName('');
    setNewLevel('beginner');
    setNewStep('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-zinc-100">動作百科庫</h1>
          <p className="text-xs text-zinc-400">
            收錄 {exercises.length} 個健身房動作（顯示 {filtered.length} 個）・點擊查看步驟與姿勢圖
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-bold shadow-sm active:scale-95 transition"
        >
          <Plus className="w-4 h-4" />
          自訂動作
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜尋動作名稱（如：臥推、深蹲、滑輪...）"
          className="w-full rounded-2xl bg-zinc-900 border border-zinc-800 pl-10 pr-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500"
        />
      </div>

      {/* Muscle Filter */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {MUSCLE_FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setMuscleFilter(f.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
              muscleFilter === f.id
                ? 'bg-emerald-500 text-zinc-950 border-emerald-500'
                : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-700'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Equipment Filter */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {EQUIPMENT_FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setEqFilter(f.id)}
            className={`px-3 py-1 rounded-xl text-xs font-medium whitespace-nowrap border transition ${
              eqFilter === f.id
                ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                : 'bg-zinc-900/60 text-zinc-400 border-zinc-800/80 hover:text-zinc-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Level Filter */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {LEVEL_FILTERS.map((f) => {
          const activeClass =
            f.id === 'all'
              ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
              : LEVEL_META[f.id].activeClass;
          return (
            <button
              key={f.id}
              onClick={() => setLevelFilter(f.id)}
              className={`px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap border transition ${
                levelFilter === f.id
                  ? activeClass
                  : 'bg-zinc-900/60 text-zinc-400 border-zinc-800/80 hover:text-zinc-200'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Exercise List */}
      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="text-center py-12 text-zinc-500 text-sm">
            找不到符合條件的動作，試試調整篩選或新增自訂動作。
          </div>
        ) : (
          filtered.map((ex) => {
            const meta = MUSCLE_META[ex.muscleGroup];
            return (
              <button
                key={ex.id}
                onClick={() => setSelected(ex)}
                className="w-full flex items-center gap-3.5 p-3.5 rounded-2xl bg-zinc-900/90 border border-zinc-800/90 hover:border-zinc-700 active:scale-[0.99] transition text-left"
              >
                <MuscleSvgIcon group={ex.muscleGroup} size={46} className="flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-zinc-100 truncate">
                      {ex.name}
                    </span>
                    {ex.isCustom && (
                      <span className="text-2xs px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400">
                        自訂
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500 truncate mt-0.5">{ex.enName}</p>
                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    <span
                      className={`text-11 px-2 py-0.5 rounded-full border ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                    <span className="text-11 px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400">
                      {EQUIPMENT_LABELS[ex.equipment]}
                    </span>
                    <span
                      className={`text-11 px-2 py-0.5 rounded-full border ${LEVEL_META[ex.level].badgeClass}`}
                    >
                      {LEVEL_META[ex.level].label}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-600 flex-shrink-0" />
              </button>
            );
          })
        )}
      </div>

      {/* Detail Modal */}
      {selected && (
        <ExerciseDetailModal
          exercise={selected}
          sessions={sessions}
          videoUrlOverride={videoOverrides[selected.id]}
          onSaveVideoUrl={onSaveVideoUrl}
          onClose={() => setSelected(null)}
        />
      )}

      {/* Add Custom Exercise Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={() => setShowAddModal(false)}
        >
          <form
            onSubmit={handleCreateCustom}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-zinc-900 border border-zinc-800 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-zinc-100">新增自訂動作</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-full bg-zinc-800 text-zinc-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-zinc-400 block mb-1">動作名稱 *</label>
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="例如：機械式胸推機"
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2.5 text-sm text-zinc-100"
                />
              </div>
              <div>
                <label className="text-xs text-zinc-400 block mb-1">英文名稱（選填）</label>
                <input
                  value={newEnName}
                  onChange={(e) => setNewEnName(e.target.value)}
                  placeholder="例如：Chest Press Machine"
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2.5 text-sm text-zinc-100"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-zinc-400 block mb-1">主練肌群</label>
                  <select
                    value={newMuscle}
                    onChange={(e) => setNewMuscle(e.target.value as MuscleGroup)}
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2.5 text-sm text-zinc-100"
                  >
                    {Object.entries(MUSCLE_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-zinc-400 block mb-1">使用器材</label>
                  <select
                    value={newEquipment}
                    onChange={(e) => setNewEquipment(e.target.value as EquipmentType)}
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2.5 text-sm text-zinc-100"
                  >
                    {Object.entries(EQUIPMENT_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs text-zinc-400 block mb-1">動作難度</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['beginner', 'intermediate', 'advanced'] as DifficultyLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setNewLevel(lvl)}
                      className={`py-2 rounded-xl text-xs font-semibold border transition ${
                        newLevel === lvl
                          ? LEVEL_META[lvl].activeClass
                          : 'bg-zinc-950 text-zinc-400 border-zinc-800'
                      }`}
                    >
                      {LEVEL_META[lvl].label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs text-zinc-400 block mb-1">動作備註 / 要領</label>
                <textarea
                  rows={2}
                  value={newStep}
                  onChange={(e) => setNewStep(e.target.value)}
                  placeholder="座椅調整高度、發力要點..."
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-zinc-100"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-emerald-500 text-zinc-950 font-bold text-sm"
            >
              加入動作庫
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
