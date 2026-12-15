import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Download,
  Trash2,
  Trophy,
  Upload,
} from 'lucide-react';
import { Exercise, MuscleGroup, WorkoutSession } from '../types';
import { MUSCLE_META, MuscleSvgIcon } from './MuscleSvgIcon';
import {
  BackupPayload,
  estimateOneRM,
  exportAllData,
  getSessionVolume,
  importAllData,
} from '../utils/storage';

interface ProgressViewProps {
  sessions: WorkoutSession[];
  exercises: Exercise[];
  onDeleteSession: (sessionId: string) => void;
  onDataImported: () => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  sessions,
  exercises,
  onDeleteSession,
  onDataImported,
}) => {
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const exerciseMap = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises]);

  const stats = useMemo(() => {
    const totalVolume = sessions.reduce((acc, s) => acc + getSessionVolume(s), 0);
    const now = Date.now();
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
    const weeklyCount = sessions.filter(
      (s) => new Date(s.finishedAt).getTime() >= weekAgo,
    ).length;

    const muscleSets: Record<MuscleGroup, number> = {
      chest: 0,
      back: 0,
      legs: 0,
      shoulders: 0,
      arms: 0,
      core: 0,
    };

    const prMap = new Map<string, { weight: number; est1RM: number; reps: number }>();

    for (const session of sessions) {
      for (const loggedEx of session.exercises) {
        const ex = exerciseMap.get(loggedEx.exerciseId);
        const completedSets = loggedEx.sets.filter((s) => s.completed);
        if (ex) {
          muscleSets[ex.muscleGroup] += completedSets.length;
        }
        for (const s of completedSets) {
          const est = estimateOneRM(s.weight, s.reps);
          const prev = prMap.get(loggedEx.exerciseId);
          if (!prev || s.weight > prev.weight || (s.weight === prev.weight && est > prev.est1RM)) {
            prMap.set(loggedEx.exerciseId, {
              weight: s.weight,
              est1RM: est,
              reps: s.reps,
            });
          }
        }
      }
    }

    const prs = Array.from(prMap.entries())
      .map(([exerciseId, pr]) => ({
        exercise: exerciseMap.get(exerciseId),
        ...pr,
      }))
      .filter((item) => item.exercise && item.weight > 0)
      .sort((a, b) => b.est1RM - a.est1RM)
      .slice(0, 8);

    const maxMuscleSets = Math.max(1, ...Object.values(muscleSets));

    return { totalVolume, weeklyCount, muscleSets, maxMuscleSets, prs };
  }, [sessions, exerciseMap]);

  const handleExport = () => {
    const payload = exportAllData();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ironlog-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BackupPayload;
      importAllData(parsed);
      onDataImported();
      alert('備份資料匯入成功！');
    } catch {
      alert('匯入失敗，請確認檔案是否為正確的 JSON 備份檔。');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5 pb-24">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-zinc-100">訓練監測與紀錄</h1>
          <p className="text-xs text-zinc-400">追蹤累積訓練量、肌群平衡與個人最佳紀錄</p>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-3.5">
          <p className="text-[11px] text-zinc-400">近 7 天訓練</p>
          <p className="text-xl font-bold text-emerald-400 mt-1">{stats.weeklyCount} 次</p>
        </div>
        <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-3.5">
          <p className="text-[11px] text-zinc-400">累積次數</p>
          <p className="text-xl font-bold text-zinc-100 mt-1">{sessions.length} 次</p>
        </div>
        <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-3.5">
          <p className="text-[11px] text-zinc-400">總訓練容量</p>
          <p className="text-lg font-bold text-zinc-100 mt-1 truncate">
            {stats.totalVolume >= 1000
              ? `${(stats.totalVolume / 1000).toFixed(1)}t`
              : `${stats.totalVolume}kg`}
          </p>
        </div>
      </div>

      {/* Muscle Distribution */}
      <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-zinc-100">
          <Activity className="w-4 h-4 text-emerald-400" />
          <span>各肌群累積組數分佈</span>
        </div>
        <div className="space-y-2.5">
          {(Object.keys(MUSCLE_META) as MuscleGroup[]).map((group) => {
            const count = stats.muscleSets[group];
            const pct = Math.round((count / stats.maxMuscleSets) * 100);
            return (
              <div key={group} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-300">{MUSCLE_META[group].label}</span>
                  <span className="text-zinc-400">{count} 組</span>
                </div>
                <div className="h-2 w-full rounded-full bg-zinc-950 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${count === 0 ? 0 : Math.max(6, pct)}%`,
                      backgroundColor: MUSCLE_META[group].accent,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* PR List */}
      <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-zinc-100">
          <Trophy className="w-4 h-4 text-amber-400" />
          <span>個人最佳紀錄 (PR)</span>
        </div>
        {stats.prs.length === 0 ? (
          <p className="text-xs text-zinc-500 py-2">
            完成第一次訓練紀錄後，系統會自動為你追蹤各動作的最大重量與估算 1RM。
          </p>
        ) : (
          <div className="divide-y divide-zinc-800/80">
            {stats.prs.map(({ exercise, weight, reps, est1RM }) => (
              <div
                key={exercise!.id}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <MuscleSvgIcon group={exercise!.muscleGroup} size={32} />
                  <span className="text-sm text-zinc-200 truncate">{exercise!.name}</span>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-bold text-zinc-100">
                    {weight} kg × {reps}
                  </p>
                  <p className="text-[11px] text-zinc-500">1RM ≈ {est1RM} kg</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Workout History */}
      <div className="space-y-2.5">
        <h2 className="text-sm font-bold text-zinc-200">歷史訓練日誌</h2>
        {sessions.length === 0 ? (
          <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800 p-6 text-center text-xs text-zinc-500">
            還沒有歷史訓練紀錄，快到「今日訓練」開始第一練吧！
          </div>
        ) : (
          sessions.map((session) => {
            const isOpen = expandedSessionId === session.id;
            const vol = getSessionVolume(session);
            const mins = Math.max(1, Math.round(session.durationSeconds / 60));
            return (
              <div
                key={session.id}
                className="rounded-2xl bg-zinc-900 border border-zinc-800 overflow-hidden"
              >
                <button
                  onClick={() => setExpandedSessionId(isOpen ? null : session.id)}
                  className="w-full p-4 flex items-center justify-between text-left"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-zinc-100 truncate">{session.name}</p>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      {new Date(session.finishedAt).toLocaleString('zh-TW', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      ・{mins} 分鐘・容量 {vol} kg
                    </p>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-zinc-500" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-zinc-500" />
                  )}
                </button>
                {isOpen && (
                  <div className="border-t border-zinc-800 p-3.5 space-y-2.5 bg-zinc-950/40">
                    {session.exercises.map((exLog, i) => {
                      const ex = exerciseMap.get(exLog.exerciseId);
                      return (
                        <div key={`${exLog.exerciseId}_${i}`} className="text-xs space-y-1">
                          <p className="font-semibold text-zinc-200">
                            {ex?.name ?? exLog.exerciseId}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {exLog.sets.map((s, si) => (
                              <span
                                key={s.id}
                                className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400"
                              >
                                #{si + 1}: {s.weight}kg × {s.reps}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                    <div className="pt-2 flex justify-end">
                      <button
                        onClick={() => {
                          if (window.confirm('確定要刪除這筆訓練紀錄嗎？')) {
                            onDeleteSession(session.id);
                          }
                        }}
                        className="flex items-center gap-1 text-xs text-rose-400 hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        刪除紀錄
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Backup & Restore */}
      <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
        <div>
          <h3 className="text-sm font-bold text-zinc-100">本地資料備份與還原</h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            所有資料皆保存在此手機瀏覽器中，建議定期匯出 JSON 備份。
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={handleExport}
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-semibold"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            匯出 JSON
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-semibold"
          >
            <Upload className="w-4 h-4 text-sky-400" />
            匯入還原
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
      </div>
    </div>
  );
};
