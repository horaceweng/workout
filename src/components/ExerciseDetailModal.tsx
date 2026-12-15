import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Lightbulb,
  PlayCircle,
  Trophy,
  X,
} from 'lucide-react';
import { Exercise, WorkoutSession } from '../types';
import { EQUIPMENT_LABELS, MUSCLE_META, MuscleSvgIcon } from './MuscleSvgIcon';
import {
  estimateOneRM,
  getExerciseImageUrl,
  getLastExerciseSets,
} from '../utils/storage';

interface ExerciseDetailModalProps {
  exercise: Exercise;
  sessions: WorkoutSession[];
  videoUrlOverride?: string;
  onSaveVideoUrl: (exerciseId: string, url: string) => void;
  onClose: () => void;
}

const LEVEL_LABELS: Record<Exercise['level'], string> = {
  beginner: '初階',
  intermediate: '中階',
  advanced: '進階',
};

export const ExerciseDetailModal: React.FC<ExerciseDetailModalProps> = ({
  exercise,
  sessions,
  videoUrlOverride,
  onSaveVideoUrl,
  onClose,
}) => {
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [imgError, setImgError] = useState<Record<number, boolean>>({});
  const [editingVideo, setEditingVideo] = useState(false);
  const effectiveVideo = videoUrlOverride ?? exercise.videoUrl ?? '';
  const [videoDraft, setVideoDraft] = useState(effectiveVideo);

  const meta = MUSCLE_META[exercise.muscleGroup];
  const lastRecord = getLastExerciseSets(exercise.id, sessions);

  // Compute personal best across all sessions
  let bestWeight = 0;
  let best1RM = 0;
  for (const s of sessions) {
    const found = s.exercises.find((e) => e.exerciseId === exercise.id);
    if (!found) continue;
    for (const set of found.sets) {
      if (!set.completed) continue;
      if (set.weight > bestWeight) bestWeight = set.weight;
      const est = estimateOneRM(set.weight, set.reps);
      if (est > best1RM) best1RM = est;
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-zinc-900 border border-zinc-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-zinc-900/95 backdrop-blur px-5 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-3 min-w-0">
            <MuscleSvgIcon group={exercise.muscleGroup} size={42} />
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-zinc-100 truncate">{exercise.name}</h2>
              <p className="text-xs text-zinc-400 truncate">{exercise.enName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
            aria-label="關閉"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Tags */}
          <div className="flex flex-wrap gap-2 text-xs">
            <span className={`px-2.5 py-1 rounded-full border font-medium ${meta.badgeClass}`}>
              主練：{meta.label}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-zinc-800 text-zinc-300 border border-zinc-700">
              器材：{EQUIPMENT_LABELS[exercise.equipment]}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-zinc-800 text-zinc-300 border border-zinc-700">
              難度：{LEVEL_LABELS[exercise.level]}
            </span>
            {exercise.secondaryMuscles.length > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-zinc-800/70 text-zinc-400 border border-zinc-800">
                輔助：{exercise.secondaryMuscles.join('、')}
              </span>
            )}
          </div>

          {/* Demonstration Images from free-exercise-db */}
          {exercise.imagePaths.length > 0 && (
            <div className="space-y-2">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-zinc-950 border border-zinc-800 flex items-center justify-center">
                {!imgError[activeImgIdx] ? (
                  <img
                    src={getExerciseImageUrl(exercise.imagePaths[activeImgIdx])}
                    alt={`${exercise.name} 動作圖 ${activeImgIdx + 1}`}
                    className="h-full w-full object-contain"
                    onError={() =>
                      setImgError((prev) => ({ ...prev, [activeImgIdx]: true }))
                    }
                  />
                ) : (
                  <div className="text-center px-6 py-8 text-zinc-500 text-sm">
                    <MuscleSvgIcon
                      group={exercise.muscleGroup}
                      size={56}
                      className="mx-auto mb-2"
                    />
                    <p>目前離線或無法載入示範圖</p>
                  </div>
                )}
                {exercise.imagePaths.length > 1 && (
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2 bg-zinc-900/90 px-3 py-1.5 rounded-full border border-zinc-700">
                    {exercise.imagePaths.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => setActiveImgIdx(idx)}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                          activeImgIdx === idx
                            ? 'bg-emerald-500 text-zinc-950'
                            : 'text-zinc-300 hover:bg-zinc-800'
                        }`}
                      >
                        {idx === 0 ? '起始姿勢' : '發力終點'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Personal Record & Last Record */}
          {(bestWeight > 0 || lastRecord) && (
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-zinc-950/70 border border-zinc-800 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-amber-400 mb-1">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>個人最佳 (PR)</span>
                </div>
                <p className="text-base font-bold text-zinc-100">
                  {bestWeight} kg
                </p>
                <p className="text-xs text-zinc-500">估算 1RM：{best1RM} kg</p>
              </div>
              <div className="rounded-2xl bg-zinc-950/70 border border-zinc-800 p-3.5">
                <div className="text-xs text-zinc-400 mb-1">上次訓練紀錄</div>
                {lastRecord ? (
                  <>
                    <p className="text-sm font-semibold text-zinc-200 truncate">
                      {lastRecord.sets
                        .slice(0, 3)
                        .map((s) => `${s.weight}×${s.reps}`)
                        .join(' / ')}
                    </p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {new Date(lastRecord.date).toLocaleDateString('zh-TW')}
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-zinc-500">尚無紀錄</p>
                )}
              </div>
            </div>
          )}

          {/* Steps */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              動作步驟
            </h3>
            <ol className="space-y-2">
              {exercise.steps.map((step, i) => (
                <li
                  key={i}
                  className="flex gap-3 text-sm text-zinc-300 leading-relaxed bg-zinc-950/50 rounded-xl p-3 border border-zinc-800/70"
                >
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold flex items-center justify-center mt-0.5">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Tips */}
          {exercise.tips.length > 0 && (
            <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-4 space-y-1.5">
              <h3 className="text-sm font-semibold text-emerald-300 flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4" />
                發力要領
              </h3>
              <ul className="space-y-1 text-sm text-emerald-100/90 list-disc list-inside">
                {exercise.tips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Common Mistakes */}
          {exercise.commonMistakes.length > 0 && (
            <div className="rounded-2xl bg-amber-500/10 border border-amber-500/20 p-4 space-y-1.5">
              <h3 className="text-sm font-semibold text-amber-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                常見錯誤提醒
              </h3>
              <ul className="space-y-1 text-sm text-amber-100/90 list-disc list-inside">
                {exercise.commonMistakes.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Custom Video Link */}
          <div className="rounded-2xl bg-zinc-950/70 border border-zinc-800 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-zinc-200 flex items-center gap-1.5">
                <PlayCircle className="w-4 h-4 text-rose-400" />
                教學影片連結（選填）
              </span>
              <button
                onClick={() => setEditingVideo(!editingVideo)}
                className="text-xs text-emerald-400 hover:underline"
              >
                {editingVideo ? '取消' : effectiveVideo ? '修改連結' : '+ 貼上 YouTube 連結'}
              </button>
            </div>
            {editingVideo ? (
              <div className="flex gap-2">
                <input
                  type="url"
                  value={videoDraft}
                  onChange={(e) => setVideoDraft(e.target.value)}
                  placeholder="https://youtube.com/..."
                  className="flex-1 rounded-xl bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500"
                />
                <button
                  onClick={() => {
                    onSaveVideoUrl(exercise.id, videoDraft);
                    setEditingVideo(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-500 text-zinc-950 text-sm font-semibold"
                >
                  儲存
                </button>
              </div>
            ) : effectiveVideo ? (
              <a
                href={effectiveVideo}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-sky-400 hover:underline break-all"
              >
                前往觀看教學影片 <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
              </a>
            ) : (
              <p className="text-xs text-zinc-500">
                可將你喜歡的 YouTube 動作教學連結存在這裡，方便在健身房隨時打開看。
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
