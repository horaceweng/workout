import React from 'react';
import { DifficultyLevel, EquipmentType, MuscleGroup } from '../types';

export const LEVEL_META: Record<
  DifficultyLevel,
  { label: string; badgeClass: string; activeClass: string }
> = {
  beginner: {
    label: '基礎',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    activeClass: 'bg-emerald-500 text-zinc-950 border-emerald-500',
  },
  intermediate: {
    label: '中階',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    activeClass: 'bg-amber-400 text-zinc-950 border-amber-400',
  },
  advanced: {
    label: '高階',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    activeClass: 'bg-rose-500 text-white border-rose-500',
  },
};

export const MUSCLE_META: Record<
  MuscleGroup,
  { label: string; colorClass: string; badgeClass: string; accent: string }
> = {
  chest: {
    label: '胸部',
    colorClass: 'text-rose-400',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    accent: '#fb7185',
  },
  back: {
    label: '背部',
    colorClass: 'text-sky-400',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    accent: '#38bdf8',
  },
  legs: {
    label: '腿部',
    colorClass: 'text-amber-400',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    accent: '#fbbf24',
  },
  shoulders: {
    label: '肩部',
    colorClass: 'text-violet-400',
    badgeClass: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    accent: '#a78bfa',
  },
  arms: {
    label: '手臂',
    colorClass: 'text-emerald-400',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    accent: '#34d399',
  },
  core: {
    label: '核心',
    colorClass: 'text-orange-400',
    badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
    accent: '#fb923c',
  },
};

export const EQUIPMENT_LABELS: Record<EquipmentType, string> = {
  barbell: '槓鈴',
  dumbbell: '啞鈴',
  cable: '滑輪纜繩',
  machine: '機械器材',
  bodyweight: '徒手',
  kettlebell: '壺鈴',
};

interface MuscleSvgIconProps {
  group: MuscleGroup;
  size?: number;
  className?: string;
}

/**
 * Minimalist anatomical silhouette SVG highlighting the target muscle group.
 */
export const MuscleSvgIcon: React.FC<MuscleSvgIconProps> = ({
  group,
  size = 40,
  className = '',
}) => {
  const accent = MUSCLE_META[group].accent;
  const base = '#27272a';
  const stroke = '#52525b';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-label={MUSCLE_META[group].label}
    >
      <rect width="64" height="64" rx="14" fill="#18181b" />
      {/* Head */}
      <circle cx="32" cy="11" r="4.5" fill={base} stroke={stroke} strokeWidth="1.4" />
      {/* Torso */}
      <path
        d="M22 19 C22 17.5 42 17.5 42 19 L40 37 L24 37 Z"
        fill={group === 'back' ? `${accent}33` : base}
        stroke={group === 'back' ? accent : stroke}
        strokeWidth="1.4"
      />
      {/* Chest */}
      <path
        d="M23.5 20.5 L31.2 20.5 L31.2 26.5 L24 26.5 Z M32.8 20.5 L40.5 20.5 L40 26.5 L32.8 26.5 Z"
        fill={group === 'chest' ? accent : '#3f3f46'}
        opacity={group === 'chest' ? 0.95 : 0.45}
      />
      {/* Core */}
      <rect
        x="27.5"
        y="27.8"
        width="9"
        height="8"
        rx="2"
        fill={group === 'core' ? accent : '#3f3f46'}
        opacity={group === 'core' ? 0.95 : 0.45}
      />
      {/* Shoulders */}
      <circle
        cx="20.5"
        cy="20.5"
        r="3.3"
        fill={group === 'shoulders' ? accent : base}
        stroke={group === 'shoulders' ? accent : stroke}
        strokeWidth="1.3"
      />
      <circle
        cx="43.5"
        cy="20.5"
        r="3.3"
        fill={group === 'shoulders' ? accent : base}
        stroke={group === 'shoulders' ? accent : stroke}
        strokeWidth="1.3"
      />
      {/* Arms */}
      <rect
        x="15.5"
        y="24"
        width="4.5"
        height="13"
        rx="2.2"
        fill={group === 'arms' ? accent : base}
        stroke={group === 'arms' ? accent : stroke}
        strokeWidth="1.2"
      />
      <rect
        x="44"
        y="24"
        width="4.5"
        height="13"
        rx="2.2"
        fill={group === 'arms' ? accent : base}
        stroke={group === 'arms' ? accent : stroke}
        strokeWidth="1.2"
      />
      {/* Back wings indicator */}
      {group === 'back' && (
        <path
          d="M22 21 L19.5 28 L24 31 Z M42 21 L44.5 28 L40 31 Z"
          fill={accent}
          opacity="0.9"
        />
      )}
      {/* Legs */}
      <rect
        x="24.5"
        y="38.5"
        width="6.2"
        height="17"
        rx="3"
        fill={group === 'legs' ? accent : base}
        stroke={group === 'legs' ? accent : stroke}
        strokeWidth="1.3"
      />
      <rect
        x="33.3"
        y="38.5"
        width="6.2"
        height="17"
        rx="3"
        fill={group === 'legs' ? accent : base}
        stroke={group === 'legs' ? accent : stroke}
        strokeWidth="1.3"
      />
    </svg>
  );
};
